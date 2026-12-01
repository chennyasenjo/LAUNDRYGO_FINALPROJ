using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace LaundryGo.Api.Services;

public sealed record CustomerAlertRequest(
    IReadOnlyList<string> Channels,
    string? Phone,
    string? Email,
    CustomerAlertOrder Order,
    CustomerAlertPayment Payment);

public sealed record CustomerAlertOrder(string OrderCode, string CustomerName);

public sealed record CustomerAlertPayment(string Method, decimal Amount, string? Reference);

public interface ICustomerAlertService
{
    Task SendCustomerAlertAsync(CustomerAlertRequest request, CancellationToken cancellationToken);
}

public sealed class CustomerAlertService(
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    ILogger<CustomerAlertService> logger) : ICustomerAlertService
{
    public async Task SendCustomerAlertAsync(CustomerAlertRequest request, CancellationToken cancellationToken)
    {
        var amount = $"₱{request.Payment.Amount:0.00}";
        var reference = string.IsNullOrWhiteSpace(request.Payment.Reference)
            ? ""
            : $" (Ref: {request.Payment.Reference})";
        var message = $"GCash payment of {amount} confirmed for Order #{request.Order.OrderCode}{reference}.";

        if (request.Channels.Contains("sms", StringComparer.OrdinalIgnoreCase))
            await SendSmsAsync(request.Phone, message, request.Order.OrderCode, cancellationToken);
        if (request.Channels.Contains("email", StringComparer.OrdinalIgnoreCase))
            await SendEmailAsync(request.Email, request.Order, message, cancellationToken);
    }

    private async Task SendSmsAsync(
        string? phone,
        string message,
        string orderCode,
        CancellationToken cancellationToken)
    {
        var apiKey = configuration["LaundryGo:Alerts:SemaphoreApiKey"];
        if (string.IsNullOrWhiteSpace(phone))
        {
            logger.LogWarning("Skipping SMS alert for {OrderCode}: customer phone is not available.", orderCode);
            return;
        }
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            logger.LogWarning("Skipping SMS alert for {OrderCode}: Semaphore API key is not configured.", orderCode);
            return;
        }

        var values = new Dictionary<string, string>
        {
            ["apikey"] = apiKey,
            ["number"] = phone,
            ["message"] = message,
        };
        var senderName = configuration["LaundryGo:Alerts:SemaphoreSenderName"];
        if (!string.IsNullOrWhiteSpace(senderName))
            values["sendername"] = senderName;

        try
        {
            using var response = await httpClientFactory.CreateClient("customer-alerts")
                .PostAsync("https://api.semaphore.co/api/v4/messages", new FormUrlEncodedContent(values), cancellationToken);
            response.EnsureSuccessStatusCode();
        }
        catch (HttpRequestException exception)
        {
            logger.LogError(exception, "SMS provider failed for order {OrderCode}.", orderCode);
        }
        catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogError(exception, "SMS provider timed out for order {OrderCode}.", orderCode);
        }
    }

    private async Task SendEmailAsync(
        string? email,
        CustomerAlertOrder order,
        string message,
        CancellationToken cancellationToken)
    {
        var apiKey = configuration["LaundryGo:Alerts:ResendApiKey"];
        var from = configuration["LaundryGo:Alerts:EmailFrom"];
        if (string.IsNullOrWhiteSpace(email))
        {
            logger.LogWarning("Skipping email alert for {OrderCode}: customer email is not available.", order.OrderCode);
            return;
        }
        if (string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(from))
        {
            logger.LogWarning("Skipping email alert for {OrderCode}: Resend API key or sender is not configured.", order.OrderCode);
            return;
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails")
        {
            Content = JsonContent.Create(new
            {
                from,
                to = new[] { email },
                subject = $"GCash payment confirmed for Order {order.OrderCode}",
                text = $"Hello {order.CustomerName},\n\n{message}",
                html = $"<p>Hello {System.Net.WebUtility.HtmlEncode(order.CustomerName)},</p><p>{System.Net.WebUtility.HtmlEncode(message)}</p>",
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        try
        {
            using var response = await httpClientFactory.CreateClient("customer-alerts")
                .SendAsync(request, cancellationToken);
            response.EnsureSuccessStatusCode();
        }
        catch (HttpRequestException exception)
        {
            logger.LogError(exception, "Email provider failed for order {OrderCode}.", order.OrderCode);
        }
        catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogError(exception, "Email provider timed out for order {OrderCode}.", order.OrderCode);
        }
    }
}
