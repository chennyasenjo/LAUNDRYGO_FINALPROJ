namespace LaundryGo.Api.Contracts;

public sealed record RegisterRequest(
    string? Name,
    string? Email,
    string? Phone,
    string? Password,
    string? Address);

public sealed record LoginRequest(
    string? Identifier,
    string? Password,
    bool RememberMe = false);

public sealed record AuthUserResponse(
    long Id,
    string Name,
    string? Email,
    string? Phone,
    string Role,
    string? Address = null,
    DateTimeOffset? CreatedAt = null,
    int RoleId = 0);

public sealed record UpdateCustomerProfileRequest(string? Name, string? Phone, string? Address);
public sealed record UpdateOwnProfileRequest(string? Name, string? Phone);

public sealed record PasswordResetRequest(string? Identifier, string? Channel);

public sealed record CompletePasswordResetRequest(
    string? Identifier,
    string? Channel,
    string? Code,
    string? NewPassword);
