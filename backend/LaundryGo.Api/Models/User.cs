namespace LaundryGo.Api.Models;

public sealed class User
{
    public long UserId { get; set; }
    public int RoleId { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public required string PasswordHash { get; set; }
    public required string FullName { get; set; }
    public string? Address { get; set; }
    public byte[]? ProfilePhoto { get; set; }
    public string? ProfilePhotoContentType { get; set; }
    public Guid SecurityStamp { get; set; } = Guid.NewGuid();
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

}
