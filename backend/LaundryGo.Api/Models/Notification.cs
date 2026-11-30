namespace LaundryGo.Api.Models;

public sealed class Notification
{
    public long NotificationId { get; set; }
    public long UserId { get; set; }
    public long? OrderId { get; set; }
    public long? TriggeredByUserId { get; set; }
    public required string Title { get; set; }
    public required string Message { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public User User { get; set; } = null!;
    public Order? Order { get; set; }
    public User? TriggeredBy { get; set; }
}
