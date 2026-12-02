using System.Net;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace LaundryGo.Api.Services;

public interface IPasswordResetDelivery
{
    bool IsConfigured();
    Task SendAsync(string destination, string code, CancellationToken cancellationToken);
}

public sealed class PasswordResetDelivery(
    IOptions<EmailSettings> emailSettings)
    : IPasswordResetDelivery
{
    public bool IsConfigured() =>
        !string.IsNullOrWhiteSpace(emailSettings.Value.SmtpServer)
        && !string.IsNullOrWhiteSpace(emailSettings.Value.SenderEmail)
        && !string.IsNullOrWhiteSpace(emailSettings.Value.AppPassword);

    public async Task SendAsync(string destination, string code, CancellationToken cancellationToken)
    {
        var settings = emailSettings.Value;
        var senderEmail = settings.SenderEmail.Trim();
        var appPassword = string.Concat(settings.AppPassword.Where(character => !char.IsWhiteSpace(character)));
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(
            string.IsNullOrWhiteSpace(settings.SenderName) ? "LaundryGo" : settings.SenderName.Trim(),
            senderEmail));
        message.To.Add(MailboxAddress.Parse(destination.Trim()));
        message.Subject = "LaundryGo Password Reset Verification";

        var safeEmail = WebUtility.HtmlEncode(destination.Trim());
        var safeCode = WebUtility.HtmlEncode(code);
        var html = $"""
            <div style="margin:0;padding:24px;background:#eef5f4;font-family:Arial,sans-serif;color:#17333a">
              <div style="max-width:620px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #d8e7e5">
                <div style="background:#183d43;padding:24px;color:#fff">
                  <div style="font-size:20px;font-weight:700">LaundryGo</div>
                  <div style="margin-top:6px;color:#b9dad5">Password Reset Verification</div>
                </div>
                <div style="padding:28px">
                  <div style="display:inline-block;background:#e8f7ef;color:#13784d;border:1px solid #b9dfca;border-radius:999px;padding:8px 12px;font-weight:700">
                    Secure account verification
                  </div>
                  <h1 style="margin:22px 0 8px;font-size:18px;color:#183d43">Your verification code</h1>
                  <div style="margin:0 0 8px;padding:18px;background:#edf7f5;border:1px solid #d8e7e5;border-radius:12px;text-align:center;color:#183d43;font-size:36px;font-weight:700;letter-spacing:10px">{safeCode}</div>
                  <div style="color:#60787d;margin-bottom:24px;text-align:center">Enter this code to reset your password.</div>
                  <table style="width:100%;border-collapse:collapse">
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1;color:#60787d">Account Email</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">{safeEmail}</td></tr>
                    <tr><td style="padding:12px 0;border-bottom:1px solid #edf2f1;color:#60787d">Expires In</td><td style="padding:12px 0;border-bottom:1px solid #edf2f1;text-align:right;font-weight:700">10 minutes</td></tr>
                    <tr><td style="padding:12px 0;color:#60787d">Requested Via</td><td style="padding:12px 0;text-align:right;font-weight:700">Email</td></tr>
                  </table>
                  <p style="margin-top:24px;padding:12px;background:#edf7f5;border-radius:10px;color:#36575d">
                    If you didn't request a password reset, ignore this email. Your password will remain unchanged.
                  </p>
                </div>
              </div>
            </div>
            """;
        var text = $"""
            LaundryGo
            Password Reset Verification

            Your verification code: {code}
            Account Email: {destination.Trim()}
            Expires In: 10 minutes
            Requested Via: Email

            If you didn't request a password reset, ignore this email. Your password will remain unchanged.
            """;
        message.Body = new Multipart("alternative")
        {
            new TextPart("plain") { Text = text },
            new TextPart("html") { Text = html },
        };

        using var client = new SmtpClient();
        await client.ConnectAsync(
            string.IsNullOrWhiteSpace(settings.SmtpServer) ? "smtp.gmail.com" : settings.SmtpServer.Trim(),
            settings.Port,
            SecureSocketOptions.StartTls,
            cancellationToken);
        await client.AuthenticateAsync(senderEmail, appPassword, cancellationToken);
        await client.SendAsync(new SendRequest(message), cancellationToken);
        await client.DisconnectAsync(true, cancellationToken);
    }
}
