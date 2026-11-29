namespace LaundryGo.Api.Models;

public sealed class OrderAddOn
{
    public long OrderId { get; set; }
    public int AddOnId { get; set; }
    public required string NameSnapshot { get; set; }
    public decimal PriceSnapshot { get; set; }

    public Order Order { get; set; } = null!;
    public AddOn AddOn { get; set; } = null!;
}
