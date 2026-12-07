namespace LaundryGo.Api.Models;

public sealed class Service
{
    public int ServiceId { get; set; }
    public required string Code { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public decimal PricePerKg { get; set; }
    public decimal MinimumWeightKg { get; set; } = 0.5m;
    public int TurnaroundHours { get; set; }
    public bool IsActive { get; set; } = true;
    public byte[]? PhotoData { get; set; }
    public string? PhotoContentType { get; set; }
    public Guid? PhotoVersion { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
