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
    string? Address = null);
