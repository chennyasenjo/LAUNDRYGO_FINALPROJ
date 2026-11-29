namespace LaundryGo.Api.Models;

public sealed class OrderStatus
{
    public int OrderStatusId { get; set; }
    public required string Code { get; set; }
    public required string Name { get; set; }
    public int SortOrder { get; set; }
    public bool IsTerminal { get; set; }
}
