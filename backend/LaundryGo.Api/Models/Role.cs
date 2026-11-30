namespace LaundryGo.Api.Models;

public sealed class Role
{
    public int RoleId { get; set; }
    public required string Code { get; set; }
    public required string Name { get; set; }

    public ICollection<User> Users { get; set; } = new List<User>();
}
