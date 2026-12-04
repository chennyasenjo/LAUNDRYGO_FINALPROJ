namespace LaundryGo.Api.Models;

public sealed class Order
{
    public long OrderId { get; set; }
    public required string OrderCode { get; set; }
    public long? CustomerUserId { get; set; }
    public long CreatedByUserId { get; set; }
    public int OrderStatusId { get; set; }
    public int ServiceId { get; set; }

    // Snapshots preserve the agreed customer and service details if profiles or prices change later.
    public required string CustomerNameSnapshot { get; set; }
    public required string CustomerPhoneSnapshot { get; set; }
    public required string ServiceNameSnapshot { get; set; }
    public decimal PricePerKgSnapshot { get; set; }
    public decimal EstimatedWeightKg { get; set; }
    public decimal EstimatedTotal { get; set; }
    public string? PromotionTitleSnapshot { get; set; }
    public decimal? PromotionDiscountPercent { get; set; }
    public decimal PromotionDiscountAmount { get; set; }
    public decimal? ActualWeightKg { get; set; }
    public int? BagsCount { get; set; }
    public required string PreferredPaymentMethod { get; set; }

    public required string Source { get; set; }
    public DateTimeOffset? RequestedAt { get; set; }
    public DateTimeOffset? EstimatedReadyAt { get; set; }
    public DateTimeOffset? ReleasedAt { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public string? Notes { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    public User? Customer { get; set; }
    public User CreatedBy { get; set; } = null!;
    public OrderStatus Status { get; set; } = null!;
    public Service Service { get; set; } = null!;
    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = new List<OrderStatusHistory>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
    public ICollection<OrderAddOn> AddOns { get; set; } = new List<OrderAddOn>();
    public ICollection<PickupToken> PickupTokens { get; set; } = new List<PickupToken>();
    public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
}
