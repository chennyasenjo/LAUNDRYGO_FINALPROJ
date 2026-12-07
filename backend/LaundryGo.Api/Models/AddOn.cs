namespace LaundryGo.Api.Models;

public sealed class AddOn
{
    public int AddOnId { get; set; }
    public required string Code { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public decimal PricePerLoad { get; set; }
    public string Unit { get; set; } = "load";
    public bool IsActive { get; set; } = true;
}
