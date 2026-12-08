namespace LaundryGo.Api.Models;

/// <summary>Stable role IDs stored directly on Users.RoleId.</summary>
public static class RoleIds
{
    public const int Customer = 1;
    public const int Staff = 2;
    public const int Owner = 3;

    public static string ToCode(int roleId) => roleId switch
    {
        Customer => "customer",
        Staff => "staff",
        Owner => "owner",
        _ => throw new ArgumentOutOfRangeException(nameof(roleId), roleId, "Unknown account role ID."),
    };

    public static int FromCode(string code) => code.Trim().ToLowerInvariant() switch
    {
        "customer" => Customer,
        "staff" => Staff,
        "owner" => Owner,
        _ => throw new ArgumentOutOfRangeException(nameof(code), code, "Unknown account role."),
    };
}
