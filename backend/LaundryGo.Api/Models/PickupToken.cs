namespace LaundryGo.Api.Models;

public sealed class PickupToken
{
    public long PickupTokenId { get; set; }
    public long OrderId { get; set; }
    public long? IssuedByUserId { get; set; }
    public required string TokenHash { get; set; }
    public required string ProtectedToken { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public Order Order { get; set; } = null!;
    public User? IssuedBy { get; set; }
}
