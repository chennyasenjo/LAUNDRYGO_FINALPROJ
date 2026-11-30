using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Text;

namespace LaundryGo.Api.Services;

public interface IPasswordResetDelivery
{
    bool IsConfigured(string channel);
    Task SendAsync(string channel, string destination, string code, CancellationToken cancellationToken);
}

public sealed class PasswordResetDelivery(IConfiguration configuration, IHttpClientFactory httpClientFactory)
    : IPasswordResetDelivery
{
    public bool IsConfigured(string channel) => channel switch
    {
        "email" => !string.IsNullOrWhiteSpace(configuration["Email:SmtpHost"])
            && !string.IsNullOrWhiteSpace(configuration["Email:FromAddress"]),
        "sms" => !string.IsNullOrWhiteSpace(configuration["Twilio:AccountSid"])
            && !string.IsNullOrWhiteSpace(configuration["Twilio:AuthToken"])
            && !string.IsNullOrWhiteSpace(configuration["Twilio:FromNumber"]),
        _ => false,
    };

    public async Task SendAsync(string channel, string destination, string code, CancellationToken cancellationToken)
    {
        var body = $"Your LaundryGo password reset code is {code}. It expires in 10 minutes.";
        if (channel == "email")
        {
            var host = configuration["Email:SmtpHost"]!;
            var from = configuration["Email:FromAddress"]!;
            var port = int.TryParse(configuration["Email:SmtpPort"], out var configuredPort) ? configuredPort : 587;
            using var message = new MailMessage(from, destination)
            {
                Subject = "LaundryGo password reset code",
                Body = body,
                IsBodyHtml = false,
            };
            using var smtp = new SmtpClient(host, port)
            {
                EnableSsl = !bool.TryParse(configuration["Email:EnableSsl"], out var enableSsl) || enableSsl,
                DeliveryMethod = SmtpDeliveryMethod.Network,
                UseDefaultCredentials = false,
            };
            var username = configuration["Email:SmtpUsername"];
            if (!string.IsNullOrWhiteSpace(username))
                smtp.Credentials = new NetworkCredential(username, configuration["Email:SmtpPassword"]);
            await smtp.SendMailAsync(message, cancellationToken);
            return;
        }

        var accountSid = configuration["Twilio:AccountSid"]!;
        var authToken = configuration["Twilio:AuthToken"]!;
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"https://api.twilio.com/2010-04-01/Accounts/{Uri.EscapeDataString(accountSid)}/Messages.json")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["To"] = ToE164(destination),
                ["From"] = configuration["Twilio:FromNumber"]!,
                ["Body"] = body,
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue(
            "Basic",
            Convert.ToBase64String(Encoding.UTF8.GetBytes($"{accountSid}:{authToken}")));
        using var response = await httpClientFactory.CreateClient().SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }

    private static string ToE164(string phone)
    {
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        if (digits.StartsWith("09", StringComparison.Ordinal) && digits.Length == 11)
            return $"+63{digits[1..]}";
        if (digits.StartsWith("639", StringComparison.Ordinal) && digits.Length == 12)
            return $"+{digits}";
        if (digits.StartsWith("63", StringComparison.Ordinal) && digits.Length == 12)
            return $"+{digits}";
        throw new FormatException("The saved phone number cannot receive SMS.");
    }
}
