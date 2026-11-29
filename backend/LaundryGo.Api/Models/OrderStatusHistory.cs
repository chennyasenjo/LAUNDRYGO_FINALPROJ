namespace LaundryGo.Api.Models;

public sealed class OrderStatusHistory
{
    public long OrderStatusHistoryId { get; set; }
    public long OrderId { get; set; }
    public int? FromStatusId { get; set; }
    public int ToStatusId { get; set; }
    public long? ChangedByUserId { get; set; }
    public string? Reason { get; set; }
    public DateTimeOffset ChangedAt { get; set; }

    public Order Order { get; set; } = null!;
    public OrderStatus? FromStatus { get; set; }
    public OrderStatus ToStatus { get; set; } = null!;
    public User? ChangedBy { get; set; }
}
