namespace LaundryGo.Api.Models;

public sealed class PasswordResetToken
{
    public long UserId { get; set; }
    public required string Channel { get; set; }
    public required byte[] CodeSalt { get; set; }
    public required string CodeHash { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset LastSentAt { get; set; }
    public int Attempts { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public User User { get; set; } = null!;
}
