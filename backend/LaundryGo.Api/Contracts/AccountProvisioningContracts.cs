namespace LaundryGo.Api.Contracts;

public sealed record OwnerSetupRequest(string? Name, string? Email, string? Phone, string? Password);
public sealed record CreateStaffRequest(string? Name, string? Email, string? Phone, string? Password);
public sealed record ChangeAccountRoleRequest(string? Role);
public sealed record ChangeAccountActiveRequest(bool IsActive);
public sealed record ResetAccountPasswordRequest(string? Password);

public sealed record ManagedAccountResponse(
    long Id,
    string Name,
    string? Email,
    string? Phone,
    string Role,
    bool IsActive,
    DateTimeOffset CreatedAt,
    int RoleId);
