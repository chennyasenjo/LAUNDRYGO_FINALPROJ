namespace LaundryGo.Api.Models;

public sealed class AuditLog
{
    public long AuditLogId { get; set; }
    public long? ActorUserId { get; set; }
    public required string ActionCode { get; set; }
    public required string EntityType { get; set; }
    public string? EntityId { get; set; }
    public string? BeforeJson { get; set; }
    public string? AfterJson { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public User? Actor { get; set; }
}
