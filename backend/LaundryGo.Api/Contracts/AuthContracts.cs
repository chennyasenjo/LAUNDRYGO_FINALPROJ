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
    bool RememberMe = false,
    string? ExpectedRole = null);

public sealed record AuthUserResponse(
    long Id,
    string Name,
    string? Email,
    string? Phone,
    string Role,
    string? Address = null,
    DateTimeOffset? CreatedAt = null,
    int RoleId = 0,
    string? ProfilePhoto = null);

public sealed record UpdateProfilePhotoRequest(string? Data, string? ContentType);

public sealed record UpdateCustomerProfileRequest(string? Name, string? Phone, string? Address);
public sealed record UpdateOwnProfileRequest(string? Name, string? Phone);

public sealed record PasswordResetRequest(string? Identifier);

public sealed record VerifyPasswordResetCodeRequest(string? Identifier, string? Code);

public sealed record CompletePasswordResetRequest(
    string? Identifier,
    string? VerificationToken,
    string? NewPassword);
