namespace LaundryGo.Api.Models;

public sealed class Payment
{
    public long PaymentId { get; set; }
    public long OrderId { get; set; }
    public long? ConfirmedByUserId { get; set; }
    public decimal Amount { get; set; }
    public required string Method { get; set; }
    public required string Status { get; set; }
    public string? Reference { get; set; }
    public string? SenderPhone { get; set; }
    public string? SubmissionNote { get; set; }
    public DateTimeOffset? ConfirmedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public Order Order { get; set; } = null!;
    public User? ConfirmedBy { get; set; }
}
