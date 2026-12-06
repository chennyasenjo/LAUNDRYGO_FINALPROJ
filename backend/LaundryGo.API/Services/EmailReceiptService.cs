      using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using System.Text;

namespace LaundryGo.Api.Services;

public interface IEmailReceiptService
{
    Task<bool> SendGcashReceiptAsync(Order order, Payment payment, CancellationToken cancellationToken);
}

public sealed class GmailReceiptService(
    IOptions<EmailSettings> emailSettings,
    IConfiguration configuration,
    LaundryGoDbContext db,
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

            var customerName = System.Net.WebUtility.HtmlEncode(order.CustomerNameSnapshot);
            var orderCode = System.Net.WebUtility.HtmlEncode(order.OrderCode);
            var serviceName = System.Net.WebUtility.HtmlEncode(order.ServiceNameSnapshot);
            var reference = System.Net.WebUtility.HtmlEncode(payment.Reference ?? "");
            var rawOrderUrl = GetOrderUrl(order.OrderCode);
            var orderUrl = System.Net.WebUtility.HtmlEncode(rawOrderUrl);
            var weight = order.ActualWeightKg ?? order.EstimatedWeightKg;
            var weightLabel = order.ActualWeightKg is not null ? "Final Weight" : "Estimated Weight";

            var html = $"""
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
                    <tr><td style="padding:12px 0">Date/Time</td><td style="padding:12px 0;text-align:right;font-weight:700">{(payment.ConfirmedAt ?? payment.CreatedAt).ToLocalTime():MMMM d, yyyy h:mm tt}</td></tr>
                  </table>
                  <p style="margin-top:24px;color:#60787d">Hello {customerName}, thank you for your GCash payment.</p>
                  <p style="margin-top:12px;padding:12px;background:#edf7f5;border-radius:10px;color:#36575d">
                    Your downloadable receipt is attached to this email.
                  </p>
                  <a href="{orderUrl}" style="display:inline-block;margin-top:8px;padding:12px 20px;border-radius:10px;background:#183d43;color:#fff;text-decoration:none;font-weight:700">
                    Open your LaundryGo order
                  </a>
                </div>
              </div>
            </body>
            </html>
            """;

            var paidAt = payment.ConfirmedAt ?? payment.CreatedAt;
            var text = $"Successful Payment through GCash\nAmount Paid: ₱{payment.Amount:0.00}\nService Availed: {order.ServiceNameSnapshot}\nOrder ID: #{order.OrderCode}\n{weightLabel}: {weight:0.###} kg\nGCash Reference Number: {payment.Reference}\nDate/Time: {paidAt.ToLocalTime():MMMM d, yyyy h:mm tt}\nYour downloadable receipt is attached to this email.\nOpen your LaundryGo order: {rawOrderUrl}";
            var safeOrderNumber = string.Concat(order.OrderCode.Select(character =>
                char.IsLetterOrDigit(character) || character is '-' or '_' ? character : '_'));
            var receiptAttachment = new MimePart("text", "html")
            {
                Content = new MimeContent(new MemoryStream(Encoding.UTF8.GetBytes(html))),
                ContentDisposition = new ContentDisposition(ContentDisposition.Attachment),
                ContentTransferEncoding = ContentEncoding.Base64,
                FileName = $"LaundryGo-Receipt-{safeOrderNumber}.html",
            };
            message.Body = new Multipart("mixed")
            {
                new Multipart("alternative")
                {
                    new TextPart("plain") { Text = text },
                    new TextPart("html") { Text = html },
                },
                receiptAttachment,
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
        var frontendBaseUrl = configuration["Frontend:BaseUrl"];
        if (string.IsNullOrWhiteSpace(frontendBaseUrl))
        {
            frontendBaseUrl = configuration.GetSection("Frontend:Origins").Get<string[]>()?
                .FirstOrDefault(origin =>
                    Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                    && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps));
        }

        if (string.IsNullOrWhiteSpace(frontendBaseUrl))
            frontendBaseUrl = "http://localhost:5173";

        return $"{frontendBaseUrl.TrimEnd('/')}/orders/{Uri.EscapeDataString(orderCode)}";
    }
}
