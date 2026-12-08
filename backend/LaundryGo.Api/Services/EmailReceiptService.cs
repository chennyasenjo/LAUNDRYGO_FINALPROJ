using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;

namespace LaundryGo.Api.Services;

public interface IEmailReceiptService
{
    Task<bool> SendGcashReceiptAsync(Order order, Payment payment, CancellationToken cancellationToken);
}

public sealed class GmailReceiptService(
    IOptions<EmailSettings> emailSettings,
    IConfiguration configuration,
    LaundryGoDbContext db,
    GcashReceiptDownloadTokenService receiptDownloadTokens,
    ILogger<GmailReceiptService> logger) : IEmailReceiptService
{
    public async Task<bool> SendGcashReceiptAsync(Order order, Payment payment, CancellationToken cancellationToken)
    {
        var settings = emailSettings.Value;
        var senderEmail = settings.SenderEmail?.Trim() ?? string.Empty;
        var appPassword = string.Concat((settings.AppPassword ?? string.Empty)
            .Where(character => !char.IsWhiteSpace(character)));

        try
        {
            var customerEmail = order.Customer?.Email;
            if (string.IsNullOrWhiteSpace(customerEmail) && order.CustomerUserId is long customerId)
            {
                customerEmail = await db.Users.AsNoTracking()
                    .Where(user => user.UserId == customerId)
                    .Select(user => user.Email)
                    .SingleOrDefaultAsync(cancellationToken);
            }
            if (string.IsNullOrWhiteSpace(customerEmail))
            {
                logger.LogError("GCash receipt email could not be delivered for {OrderCode}: the customer's registered email is missing.", order.OrderCode);
                return false;
            }
            if (string.IsNullOrWhiteSpace(senderEmail) || string.IsNullOrWhiteSpace(appPassword))
            {
                logger.LogError("GCash receipt email could not be delivered for {OrderCode}: configure EmailSettings:SenderEmail and EmailSettings:AppPassword using .NET User Secrets or environment variables.", order.OrderCode);
                return false;
            }

            var senderName = settings.SenderName.Trim();
            var smtpServer = settings.SmtpServer.Trim();
            var port = settings.Port;

            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(
                string.IsNullOrWhiteSpace(senderName) ? "LaundryGo" : senderName,
                senderEmail));
            message.To.Add(MailboxAddress.Parse(customerEmail.Trim()));
            message.Subject = $"LaundryGo GCash Receipt - {order.OrderCode}";

            var rawOrderUrl = GetOrderUrl(order.OrderCode);
            var receiptToken = receiptDownloadTokens.Create(order.OrderId, payment.PaymentId);
            var downloadReceiptUrl = GetReceiptDownloadUrl(receiptToken);
            var html = GcashReceiptTemplate.RenderEmail(order, payment, downloadReceiptUrl, rawOrderUrl);
            var text = GcashReceiptTemplate.RenderPlainText(order, payment, downloadReceiptUrl, rawOrderUrl);
            message.Body = new Multipart("alternative")
            {
                new TextPart("plain") { Text = text },
                new TextPart("html") { Text = html },
            };

            using var client = new SmtpClient();
            await client.ConnectAsync(
                string.IsNullOrWhiteSpace(smtpServer) ? "smtp.gmail.com" : smtpServer,
                port,
                SecureSocketOptions.StartTls,
                cancellationToken);
            await client.AuthenticateAsync(senderEmail, appPassword, cancellationToken);
            await client.SendAsync(new SendRequest(message), cancellationToken);
            await client.DisconnectAsync(true, cancellationToken);
            logger.LogInformation("Gmail GCash receipt sent for order {OrderCode} to the customer's registered address.", order.OrderCode);
            return true;
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "GCash receipt email delivery failed for order {OrderCode} via SMTP; the database payment remains confirmed.", order.OrderCode);
            return false;
        }
    }

    private string GetOrderUrl(string orderCode)
    {
        return $"{GetFrontendBaseUrl()}/orders/{Uri.EscapeDataString(orderCode)}";
    }

    private string GetReceiptDownloadUrl(string token)
    {
        var backendBaseUrl = NormalizeBaseUrl(configuration["Backend:BaseUrl"])
            ?? GetConfiguredFrontendBaseUrl()
            ?? "http://localhost:5148";

        return $"{backendBaseUrl}/api/receipts/gcash/download?token={Uri.EscapeDataString(token)}";
    }

    private string GetFrontendBaseUrl()
    {
        var frontendBaseUrl = GetConfiguredFrontendBaseUrl();
        return string.IsNullOrWhiteSpace(frontendBaseUrl) ? "http://localhost:5173" : frontendBaseUrl;
    }

    private string? GetConfiguredFrontendBaseUrl()
    {
        var frontendBaseUrl = NormalizeBaseUrl(configuration["Frontend:BaseUrl"]);
        if (frontendBaseUrl is not null) return frontendBaseUrl;

        return configuration.GetSection("Frontend:Origins").Get<string[]>()?
            .Select(NormalizeBaseUrl)
            .FirstOrDefault(origin => origin is not null);
    }

    private static string? NormalizeBaseUrl(string? value)
    {
        var baseUrl = value?.Trim().TrimEnd('/');
        return Uri.TryCreate(baseUrl, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
                ? baseUrl
                : null;
    }
}

public readonly record struct GcashReceiptDownloadClaims(long OrderId, long PaymentId);

public sealed class GcashReceiptDownloadTokenService(IDataProtectionProvider dataProtection)
{
    private static readonly TimeSpan TokenLifetime = TimeSpan.FromDays(365);
    private readonly ITimeLimitedDataProtector protector = dataProtection
        .CreateProtector("LaundryGo.GcashReceiptDownload.v1")
        .ToTimeLimitedDataProtector();

    public string Create(long orderId, long paymentId)
    {
        var payload = string.Create(
            CultureInfo.InvariantCulture,
            $"{orderId}:{paymentId}");
        return protector.Protect(payload, TokenLifetime);
    }

    public bool TryRead(string token, out GcashReceiptDownloadClaims claims)
    {
        claims = default;
        if (string.IsNullOrWhiteSpace(token)) return false;

        string payload;
        try
        {
            payload = protector.Unprotect(token);
        }
        catch (CryptographicException)
        {
            return false;
        }

        var parts = payload.Split(':');
        if (parts.Length != 2
            || !long.TryParse(parts[0], NumberStyles.None, CultureInfo.InvariantCulture, out var orderId)
            || !long.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out var paymentId)
            || orderId <= 0
            || paymentId <= 0)
            return false;

        claims = new GcashReceiptDownloadClaims(orderId, paymentId);
        return true;
    }
}

public static class GcashReceiptTemplate
{
    public static string RenderEmail(
        Order order,
        Payment payment,
        string downloadReceiptUrl,
        string orderUrl)
    {
        var escapedDownloadUrl = WebUtility.HtmlEncode(downloadReceiptUrl);
        var escapedOrderUrl = WebUtility.HtmlEncode(orderUrl);
        var actions = $"""
          <div style="margin-top:24px">
            <a href="{escapedDownloadUrl}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:10px;background:#183d43;color:#fff;text-decoration:none;font-weight:700">
              Download Receipt
            </a>
            <a href="{escapedOrderUrl}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 19px;border:1px solid #183d43;border-radius:10px;color:#183d43;text-decoration:none;font-weight:700">
              Open your LaundryGo order
            </a>
          </div>
          """;

        return Render(order, payment, actions);
    }

    public static string RenderDownload(Order order, Payment payment) =>
        Render(order, payment, """
          <p style="margin-top:24px;color:#60787d">Keep this receipt for your records.</p>
          """);

    public static string RenderPlainText(
        Order order,
        Payment payment,
        string downloadReceiptUrl,
        string orderUrl)
    {
        var weight = order.ActualWeightKg ?? order.EstimatedWeightKg;
        var weightLabel = order.ActualWeightKg is not null ? "Final Weight" : "Estimated Weight";
        var paidAt = payment.ConfirmedAt ?? payment.CreatedAt;

        return $"Successful Payment through GCash\n"
            + $"Amount Paid: ₱{payment.Amount:0.00}\n"
            + $"Service Availed: {order.ServiceNameSnapshot}\n"
            + $"Order ID: #{order.OrderCode}\n"
            + $"{weightLabel}: {weight:0.###} kg\n"
            + $"GCash Reference Number: {payment.Reference}\n"
            + $"Date/Time: {paidAt.ToLocalTime():MMMM d, yyyy h:mm tt}\n\n"
            + $"Download Receipt: {downloadReceiptUrl}\n"
            + $"Open your LaundryGo order: {orderUrl}";
    }

    private static string Render(Order order, Payment payment, string actions)
    {
        var customerName = WebUtility.HtmlEncode(order.CustomerNameSnapshot);
        var orderCode = WebUtility.HtmlEncode(order.OrderCode);
        var serviceName = WebUtility.HtmlEncode(order.ServiceNameSnapshot);
        var reference = WebUtility.HtmlEncode(payment.Reference ?? "");
        var weight = order.ActualWeightKg ?? order.EstimatedWeightKg;
        var weightLabel = order.ActualWeightKg is not null ? "Final Weight" : "Estimated Weight";
        var paidAt = payment.ConfirmedAt ?? payment.CreatedAt;

        return $"""
            <!doctype html>
            <html lang="en">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>LaundryGo GCash Receipt - {orderCode}</title>
            </head>
            <body style="margin:0;padding:24px;background:#eef5f4;font-family:Arial,sans-serif;color:#17333a">
              <div style="max-width:620px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #d8e7e5">
                <div style="background:#183d43;padding:24px;color:#fff">
                  <div style="font-size:20px;font-weight:700">LaundryGo</div>
                  <div style="margin-top:6px;color:#b9dad5">Digital GCash Receipt</div>
                </div>
                <div style="padding:28px">
                  <div style="display:inline-block;background:#e8f7ef;color:#13784d;border:1px solid #b9dfca;border-radius:999px;padding:8px 12px;font-weight:700">
                    Successful Payment through GCash
                  </div>
                  <h1 style="margin:22px 0 4px;font-size:30px;color:#183d43">₱{payment.Amount:0.00}</h1>
                  <div style="color:#60787d;margin-bottom:24px">Amount Paid</div>
                  <table style="width:100%;border-collapse:collapse">
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1">Service Availed</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">{serviceName}</td></tr>
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1">Order ID</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">#{orderCode}</td></tr>
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1">{weightLabel}</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">{weight:0.###} kg</td></tr>
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1">GCash Reference Number</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">{reference}</td></tr>
                    <tr><td style="padding:12px 0">Date/Time</td><td style="padding:12px 0;text-align:right;font-weight:700">{paidAt.ToLocalTime():MMMM d, yyyy h:mm tt}</td></tr>
                  </table>
                  <p style="margin-top:24px;color:#60787d">Hello {customerName}, thank you for your GCash payment.</p>
                  {actions}
                </div>
              </div>
            </body>
            </html>
            """;
    }
}
