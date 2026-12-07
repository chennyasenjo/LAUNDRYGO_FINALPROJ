using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using LaundryGo.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static partial class AuthEndpoints
{
    private const int ResetCodeLifetimeMinutes = 10;
    private const int ResetCodeCooldownSeconds = 60;
    private const int MaxResetAttempts = 5;
    private const string ResetProofPurpose = "LaundryGo.PasswordReset.VerifiedCode.v1";

    private sealed record ChangeCustomerPasswordRequest(string? CurrentPassword, string? NewPassword, string? ConfirmPassword);

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var auth = endpoints.MapGroup("/api/auth").WithTags("Authentication");
        auth.MapPost("/register", RegisterAsync).AllowAnonymous();
        auth.MapPost("/login", LoginAsync).AllowAnonymous();
        auth.MapPost("/password-reset/request", RequestPasswordResetAsync)
            .AllowAnonymous()
            .RequireRateLimiting("password-reset");
        auth.MapPost("/password-reset/verify", VerifyPasswordResetCodeAsync)
            .AllowAnonymous()
            .RequireRateLimiting("password-reset");
        auth.MapPost("/password-reset/complete", CompletePasswordResetAsync)
            .AllowAnonymous()
            .RequireRateLimiting("password-reset");
        auth.MapGet("/me", GetCurrentUser).RequireAuthorization();
        auth.MapPatch("/profile", UpdateOwnProfileAsync)
            .RequireAuthorization(policy => policy.RequireRole("owner", "staff"));
        // Logout must also clear expired or unreadable auth cookies.
        auth.MapPost("/logout", LogoutAsync).AllowAnonymous();
        auth.MapGet("/customer/profile", GetCustomerProfile)
            .RequireAuthorization(policy => policy.RequireRole("customer"));
        auth.MapPatch("/customer/profile", UpdateCustomerProfileAsync)
            .RequireAuthorization(policy => policy.RequireRole("customer"));
        auth.MapPost("/customer/change-password", ChangeCustomerPasswordAsync)
            .RequireAuthorization(policy => policy.RequireRole("customer"));
        return endpoints;
    }

    private static async Task<IResult> ChangeCustomerPasswordAsync(
        ChangeCustomerPasswordRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();

        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrEmpty(request.CurrentPassword))
            errors["currentPassword"] = ["Enter your current password."];
        if (!PasswordMeetsRequirements(request.NewPassword))
            errors["newPassword"] = ["Use 8–128 characters with an uppercase letter, lowercase letter, and number."];
        if (request.NewPassword != request.ConfirmPassword)
            errors["confirmPassword"] = ["The new passwords do not match."];
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

       var user = await db.Users
    .SingleOrDefaultAsync(
        item => item.UserId == userId &&
                item.IsActive &&
                item.RoleId == RoleIds.Customer,
        cancellationToken);
        if (user is null) return Results.Unauthorized();
        if (VerifyPassword(user, passwordHasher, request.CurrentPassword!) == PasswordVerificationResult.Failed)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["currentPassword"] = ["Your current password is incorrect."] });
        if (request.CurrentPassword == request.NewPassword)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["newPassword"] = ["Choose a password different from your current one."] });

        user.PasswordHash = passwordHasher.HashPassword(user, request.NewPassword!);
        user.SecurityStamp = Guid.NewGuid();
        user.UpdatedAt = DateTimeOffset.UtcNow;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = user.UserId,
            ActionCode = "auth.customer_password_changed",
            EntityType = "User",
            EntityId = user.UserId.ToString(System.Globalization.CultureInfo.InvariantCulture),
            CreatedAt = user.UpdatedAt,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(new { message = "Password updated successfully." });
    }

    private static async Task<IResult> RequestPasswordResetAsync(
        PasswordResetRequest request,
        IConfiguration configuration,
        IPasswordResetDelivery delivery,
        LaundryGoDbContext db,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        var rawIdentifier = request.Identifier?.Trim();
        if (string.IsNullOrWhiteSpace(rawIdentifier) || rawIdentifier.Length > 254)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["identifier"] = ["Enter your registered Gmail address."] });

        var identifier = rawIdentifier.ToLowerInvariant();
        if (!IsValidGmailAddress(identifier))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["identifier"] = ["Enter a valid Gmail address ending in @gmail.com."] });

        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == identifier, cancellationToken);
        if (user is null)
            return Results.NotFound(new { error = "No registered LaundryGo account exists for this Gmail address." });
        if (!user.IsActive)
            return Results.Conflict(new { error = "This registered account is inactive. Contact LaundryGo support for help." });

        var destination = user.Email;
        if (string.IsNullOrWhiteSpace(destination))
            return Results.NotFound(new { error = "No registered LaundryGo account exists for this Gmail address." });

        var pepper = configuration["PasswordReset:CodePepper"];
        if (string.IsNullOrWhiteSpace(pepper) || Encoding.UTF8.GetByteCount(pepper) < 32 || !delivery.IsConfigured())
            return Results.Problem("Password reset delivery is not configured. Contact the administrator.", statusCode: StatusCodes.Status503ServiceUnavailable);

        var now = DateTimeOffset.UtcNow;
        var reset = await db.PasswordResetTokens.SingleOrDefaultAsync(item => item.UserId == user.UserId, cancellationToken);
        if (reset is not null && now - reset.LastSentAt < TimeSpan.FromSeconds(ResetCodeCooldownSeconds))
            return Results.Conflict(new { error = "A verification code was sent recently. Check your Gmail inbox or wait 60 seconds before requesting another." });

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6", System.Globalization.CultureInfo.InvariantCulture);
        var salt = RandomNumberGenerator.GetBytes(16);
        if (reset is null)
        {
            reset = new PasswordResetToken
            {
                UserId = user.UserId,
                Channel = "email",
                CodeSalt = salt,
                CodeHash = HashResetCode(user.UserId, code, salt, pepper),
                ExpiresAt = now.AddMinutes(ResetCodeLifetimeMinutes),
                LastSentAt = now,
                Attempts = 0,
            };
            db.PasswordResetTokens.Add(reset);
        }
        else
        {
            reset.Channel = "email";
            reset.CodeSalt = salt;
            reset.CodeHash = HashResetCode(user.UserId, code, salt, pepper);
            reset.ExpiresAt = now.AddMinutes(ResetCodeLifetimeMinutes);
            reset.LastSentAt = now;
            reset.Attempts = 0;
        }

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = user.UserId,
            ActionCode = "auth.password_reset_requested",
            EntityType = "User",
            EntityId = user.UserId.ToString(System.Globalization.CultureInfo.InvariantCulture),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);

        try
        {
            await delivery.SendAsync(destination, code, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            loggerFactory.CreateLogger("PasswordReset").LogError(exception, "Password reset email delivery failed.");
            try
            {
                db.PasswordResetTokens.Remove(reset);
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException cleanupException)
            {
                loggerFactory.CreateLogger("PasswordReset").LogError(cleanupException, "Could not remove an undelivered password reset code.");
            }
            return Results.Problem("We couldn't send the verification email. Check the SMTP settings and try again.", statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        return Results.Ok(new { sent = true, message = "A verification code was sent to your Gmail address." });
    }

    private static async Task<IResult> VerifyPasswordResetCodeAsync(
        VerifyPasswordResetCodeRequest request,
        IConfiguration configuration,
        IDataProtectionProvider dataProtectionProvider,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (request.Code is not { Length: 6 } code || !code.All(char.IsDigit))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["code"] = ["Enter the 6-digit verification code."] });
        if (string.IsNullOrWhiteSpace(request.Identifier) || request.Identifier.Trim().Length > 254)
            return InvalidResetCode();

        var identifier = request.Identifier.Trim().ToLowerInvariant();
        if (!IsValidGmailAddress(identifier))
            return InvalidResetCode();

        var pepper = configuration["PasswordReset:CodePepper"];
        if (string.IsNullOrWhiteSpace(pepper) || Encoding.UTF8.GetByteCount(pepper) < 32)
            return Results.Problem("Password reset is not configured. Contact the administrator.", statusCode: StatusCodes.Status503ServiceUnavailable);

        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == identifier && item.IsActive, cancellationToken);
        if (user is null)
            return InvalidResetCode();

        var reset = await db.PasswordResetTokens.SingleOrDefaultAsync(item => item.UserId == user.UserId, cancellationToken);
        var now = DateTimeOffset.UtcNow;
        if (reset is null || reset.Channel != "email" || reset.ExpiresAt <= now || reset.Attempts >= MaxResetAttempts)
            return InvalidResetCode();

        var expectedHash = HashResetCode(user.UserId, code, reset.CodeSalt, pepper);
        var expectedBytes = Convert.FromHexString(expectedHash);
        var actualBytes = Convert.FromHexString(reset.CodeHash);
        if (!CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes))
        {
            reset.Attempts = Math.Min(reset.Attempts + 1, MaxResetAttempts);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                // Concurrent guesses still count as failures; do not disclose row state.
            }
            return InvalidResetCode();
        }

        var lifetime = reset.ExpiresAt - now;
        if (lifetime <= TimeSpan.Zero)
            return InvalidResetCode();

        var payload = $"{user.UserId.ToString(System.Globalization.CultureInfo.InvariantCulture)}:{reset.CodeHash}:{reset.ExpiresAt.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture)}";
        var protector = dataProtectionProvider
            .CreateProtector(ResetProofPurpose)
            .ToTimeLimitedDataProtector();
        var verificationToken = protector.Protect(payload, lifetime);
        return Results.Ok(new { verified = true, verificationToken });
    }

    private static async Task<IResult> CompletePasswordResetAsync(
        CompletePasswordResetRequest request,
        IConfiguration configuration,
        IDataProtectionProvider dataProtectionProvider,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (!PasswordMeetsRequirements(request.NewPassword))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["newPassword"] = ["Use 8–128 characters with an uppercase letter, lowercase letter, and number."] });
        if (string.IsNullOrWhiteSpace(request.Identifier) || request.Identifier.Trim().Length > 254)
            return InvalidResetCode();
        if (request.VerificationToken is not { Length: > 0 and <= 4096 } verificationToken)
            return InvalidResetCode();

        var identifier = request.Identifier.Trim().ToLowerInvariant();
        if (!IsValidGmailAddress(identifier))
            return InvalidResetCode();

        var pepper = configuration["PasswordReset:CodePepper"];
        if (string.IsNullOrWhiteSpace(pepper) || Encoding.UTF8.GetByteCount(pepper) < 32)
            return Results.Problem("Password reset is not configured. Contact the administrator.", statusCode: StatusCodes.Status503ServiceUnavailable);

        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == identifier && item.IsActive, cancellationToken);
        if (user is null)
            return InvalidResetCode();

        var reset = await db.PasswordResetTokens.SingleOrDefaultAsync(item => item.UserId == user.UserId, cancellationToken);
        var now = DateTimeOffset.UtcNow;
        if (reset is null || reset.Channel != "email" || reset.ExpiresAt <= now || reset.Attempts >= MaxResetAttempts)
            return InvalidResetCode();

        string proofPayload;
        DateTimeOffset proofExpiresAt;
        try
        {
            var protector = dataProtectionProvider
                .CreateProtector(ResetProofPurpose)
                .ToTimeLimitedDataProtector();
            proofPayload = protector.Unprotect(verificationToken, out proofExpiresAt);
        }
        catch (CryptographicException)
        {
            return InvalidResetCode();
        }

        var proofParts = proofPayload.Split(':');
        if (proofParts.Length != 3
            || !long.TryParse(proofParts[0], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out var proofUserId)
            || !long.TryParse(proofParts[2], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out var proofExpiry)
            || proofUserId != user.UserId
            || proofExpiry != reset.ExpiresAt.ToUnixTimeSeconds()
            || proofExpiresAt <= now
            || !CryptographicOperations.FixedTimeEquals(
                Encoding.ASCII.GetBytes(proofParts[1]),
                Encoding.ASCII.GetBytes(reset.CodeHash)))
            return InvalidResetCode();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        user.PasswordHash = passwordHasher.HashPassword(user, request.NewPassword!);
        user.SecurityStamp = Guid.NewGuid();
        user.UpdatedAt = now;
        db.PasswordResetTokens.Remove(reset);
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = user.UserId,
            ActionCode = "auth.password_reset_completed",
            EntityType = "User",
            EntityId = user.UserId.ToString(System.Globalization.CultureInfo.InvariantCulture),
            CreatedAt = now,
        });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(cancellationToken);
            return InvalidResetCode();
        }

        return Results.Ok(new { message = "Password reset successfully. You can now sign in." });
    }

    private static IResult InvalidResetCode() =>
        Results.BadRequest(new { error = "The code is invalid or expired. Request a new code and try again." });

    private static bool IsValidGmailAddress(string email) =>
        email.EndsWith("@gmail.com", StringComparison.Ordinal)
        && System.Net.Mail.MailAddress.TryCreate(email, out var parsed)
        && string.Equals(parsed.Address, email, StringComparison.Ordinal);

    private static string HashResetCode(long userId, string code, byte[] salt, string pepper)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(pepper));
        var payload = Encoding.UTF8.GetBytes($"{userId}:{Convert.ToBase64String(salt)}:{code}");
        return Convert.ToHexString(hmac.ComputeHash(payload));
    }

    private static bool PasswordMeetsRequirements(string? password) =>
        password is { Length: >= 8 and <= 128 }
        && password.Any(char.IsLower)
        && password.Any(char.IsUpper)
        && password.Any(char.IsDigit);

    private static async Task<IResult> RegisterAsync(
        RegisterRequest request,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var errors = ValidateRegistration(request);
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        var name = request.Name!.Trim();
        var email = NormalizeEmail(request.Email);
        var phone = NormalizePhone(request.Phone);

        var duplicate = await db.Users.AnyAsync(user =>
            (email != null && user.Email == email) ||
            (phone != null && user.Phone == phone), cancellationToken);
        if (duplicate)
            return Results.Conflict(new { error = "An account already uses that email or phone number." });

        var now = DateTimeOffset.UtcNow;
        var user = new User
        {
            RoleId = RoleIds.Customer,
            Email = email,
            Phone = phone,
            FullName = name,
            Address = request.Address!.Trim(),
            PasswordHash = string.Empty,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password!);

        db.Users.Add(user);
        try
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            db.AuditLogs.Add(new AuditLog
            {
                ActorUserId = user.UserId,
                ActionCode = "auth.registered",
                EntityType = "User",
                EntityId = user.UserId.ToString(),
                CreatedAt = now,
            });
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            return Results.Conflict(new { error = "An account already uses that email or phone number." });
        }

        return Results.Json(ToResponse(user, RoleIds.ToCode(user.RoleId)), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        HttpContext httpContext,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var expectedRole = request.ExpectedRole?.Trim().ToLowerInvariant();
        if (expectedRole is not ("customer" or "staff" or "owner"))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["expectedRole"] = ["Choose the Customer, Staff, or Admin portal."],
            });
        }

        if (string.IsNullOrWhiteSpace(request.Identifier) || request.Identifier.Length > 254
            || string.IsNullOrEmpty(request.Password) || request.Password.Length > 128)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["credentials"] = ["Enter a valid email or phone number and a password of no more than 128 characters."],
            });
        }

        var identifier = NormalizeIdentifier(request.Identifier);
        var user = await db.Users.SingleOrDefaultAsync(account =>
            account.Email == identifier || account.Phone == identifier, cancellationToken);

        if (user is null)
        {
            // Keep unknown-account attempts close to the cost of password verification.
            var dummyUser = new User { FullName = "", PasswordHash = string.Empty };
            _ = passwordHasher.HashPassword(dummyUser, request.Password);
            return InvalidCredentials();
        }

        var passwordResult = VerifyPassword(user, passwordHasher, request.Password);
        if (!user.IsActive || passwordResult == PasswordVerificationResult.Failed)
        {
            return InvalidCredentials();
        }

        var actualRole = RoleIds.ToCode(user.RoleId);
        if (!string.Equals(actualRole, expectedRole, StringComparison.Ordinal))
        {
            var portal = actualRole switch
            {
                "owner" => "Admin",
                "staff" => "Staff",
                _ => "Customer",
            };
            return Results.Json(
                new { error = $"This account belongs to the {portal} portal. Sign in through the matching portal." },
                statusCode: StatusCodes.Status403Forbidden);
        }

        // A verified legacy PBKDF2 hash is upgraded to BCrypt during this login.
        if (passwordResult == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            user.UpdatedAt = DateTimeOffset.UtcNow;
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, RoleIds.ToCode(user.RoleId)),
            new("security_stamp", user.SecurityStamp.ToString("D")),
        };
        if (user.Email is not null) claims.Add(new Claim(ClaimTypes.Email, user.Email));
        if (user.Phone is not null) claims.Add(new Claim(ClaimTypes.MobilePhone, user.Phone));

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var properties = new AuthenticationProperties
        {
            IsPersistent = request.RememberMe,
            AllowRefresh = true,
        };
        if (request.RememberMe)
            properties.ExpiresUtc = DateTimeOffset.UtcNow.AddDays(14);

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = user.UserId,
            ActionCode = "auth.login",
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            CreatedAt = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync(cancellationToken);

        await httpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            properties);

        return Results.Ok(ToResponse(user, RoleIds.ToCode(user.RoleId)));
    }

    private static async Task<IResult> GetCurrentUser(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(id, out var userId))
            return Results.Unauthorized();

        var user = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive, cancellationToken);
        return user is null ? Results.Unauthorized() : Results.Ok(ToResponse(user, RoleIds.ToCode(user.RoleId)));
    }

    private static async Task<IResult> GetCustomerProfile(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive && item.RoleId == RoleIds.Customer, cancellationToken);
        return user is null ? Results.NotFound(new { error = "Customer account not found." }) : Results.Ok(ToResponse(user, RoleIds.ToCode(user.RoleId)));
    }

    private static async Task<IResult> UpdateCustomerProfileAsync(
        UpdateCustomerProfileRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive && item.RoleId == RoleIds.Customer, cancellationToken);
        if (user is null) return Results.NotFound(new { error = "Customer account not found." });

        var name = request.Name?.Trim();
        var phone = NormalizePhone(request.Phone);
        var address = request.Address?.Trim();
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(name) || name.Length > 120)
            errors["name"] = ["Enter a name up to 120 characters."];
        if (phone is { Length: > 32 } || (phone is not null && !PhonePattern().IsMatch(phone)))
            errors["phone"] = ["Enter a valid phone number."];
        if (address?.Length > 500)
            errors["address"] = ["Address must be 500 characters or fewer."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (phone is not null && await db.Users.AnyAsync(item => item.UserId != userId && item.Phone == phone, cancellationToken))
            return Results.Conflict(new { error = "An account already uses that phone number." });

        var before = new { user.FullName, user.Phone, user.Address };
        user.FullName = name!;
        user.Phone = phone;
        user.Address = address!;
        user.UpdatedAt = DateTimeOffset.UtcNow;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = userId,
            ActionCode = "customer.profile_updated",
            EntityType = "User",
            EntityId = userId.ToString(),
            BeforeJson = System.Text.Json.JsonSerializer.Serialize(before),
            AfterJson = System.Text.Json.JsonSerializer.Serialize(new { user.FullName, user.Phone, user.Address }),
            CreatedAt = user.UpdatedAt,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToResponse(user, RoleIds.ToCode(user.RoleId)));
    }

    private static async Task<IResult> UpdateOwnProfileAsync(
        UpdateOwnProfileRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive
                && (item.RoleId == RoleIds.Owner || item.RoleId == RoleIds.Staff), cancellationToken);
        if (user is null) return Results.NotFound(new { error = "Account not found." });

        var name = request.Name?.Trim();
        var phone = NormalizePhone(request.Phone);
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(name) || name.Length > 120)
            errors["name"] = ["Enter a name up to 120 characters."];
        if (phone is { Length: > 32 } || (phone is not null && !PhonePattern().IsMatch(phone)))
            errors["phone"] = ["Enter a valid phone number."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (phone is not null && await db.Users.AnyAsync(item => item.UserId != userId && item.Phone == phone, cancellationToken))
            return Results.Conflict(new { error = "An account already uses that phone number." });

        var before = new { user.FullName, user.Phone };
        user.FullName = name!;
        user.Phone = phone;
        user.UpdatedAt = DateTimeOffset.UtcNow;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = userId,
            ActionCode = "account.profile_updated",
            EntityType = "User",
            EntityId = userId.ToString(),
            BeforeJson = System.Text.Json.JsonSerializer.Serialize(before),
            AfterJson = System.Text.Json.JsonSerializer.Serialize(new { user.FullName, user.Phone }),
            CreatedAt = user.UpdatedAt,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToResponse(user, RoleIds.ToCode(user.RoleId)));
    }

    private static async Task<IResult> LogoutAsync(
        HttpContext httpContext,
        LaundryGoDbContext db,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        await httpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

        var actorId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (long.TryParse(actorId, out var userId))
        {
            db.AuditLogs.Add(new AuditLog
            {
                ActorUserId = userId,
                ActionCode = "auth.logout",
                EntityType = "User",
                EntityId = userId.ToString(),
                CreatedAt = DateTimeOffset.UtcNow,
            });
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception)
            {
                // Auditing failure must not prevent the browser from receiving the expired cookie.
                loggerFactory.CreateLogger("AuthLogout").LogWarning(
                    exception,
                    "Could not write the audit record for a logout request.");
            }
        }

        return Results.NoContent();
    }

    private static IResult InvalidCredentials() =>
        Results.Json(new { error = "Invalid email/phone or password." }, statusCode: StatusCodes.Status401Unauthorized);

    private static PasswordVerificationResult VerifyPassword(
        User user,
        IPasswordHasher<User> passwordHasher,
        string password)
    {
        try
        {
            return passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        }
        catch (FormatException)
        {
            return PasswordVerificationResult.Failed;
        }
    }

    private static AuthUserResponse ToResponse(User user, string role) =>
        new(user.UserId, user.FullName, user.Email, user.Phone, role, user.Address, user.CreatedAt, user.RoleId);

    private static Dictionary<string, string[]> ValidateRegistration(RegisterRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        void Add(string key, string message) => errors[key] = [message];

        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 120)
            Add("name", "Enter a name up to 120 characters.");

        var email = NormalizeEmail(request.Email);
        var phone = NormalizePhone(request.Phone);
        if (email is null && phone is null)
            Add("email", "Enter an email address or phone number.");
        else if (email is not null && (!System.Net.Mail.MailAddress.TryCreate(email, out var parsed) || parsed.Address != email))
            Add("email", "Enter a valid email address.");

        if (email is { Length: > 254 })
            Add("email", "Email address must be 254 characters or fewer.");
        if (phone is { Length: > 32 } || (phone is not null && !PhonePattern().IsMatch(phone)))
            Add("phone", "Enter a valid phone number.");

        if (string.IsNullOrWhiteSpace(request.Address) || request.Address.Trim().Length > 500)
            Add("address", "Enter an address up to 500 characters.");

        var password = request.Password;
        if (string.IsNullOrEmpty(password) || password.Length < 8 || password.Length > 128
            || !password.Any(char.IsLower) || !password.Any(char.IsUpper) || !password.Any(char.IsDigit))
            Add("password", "Use 8–128 characters with an uppercase letter, lowercase letter, and number.");

        return errors;
    }

    private static string? NormalizeEmail(string? email) =>
        string.IsNullOrWhiteSpace(email) ? null : email.Trim().ToLowerInvariant();

    private static string? NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return null;
        var normalized = PhoneSeparators().Replace(phone.Trim(), "");
        if (normalized.StartsWith("+63", StringComparison.Ordinal))
            normalized = "0" + normalized[3..];
        return normalized;
    }

    private static string NormalizeIdentifier(string identifier)
    {
        var value = identifier.Trim();
        return value.Contains('@') ? NormalizeEmail(value)! : NormalizePhone(value)!;
    }

    [GeneratedRegex(@"^[+]?\d{7,16}$")]
    private static partial Regex PhonePattern();

    [GeneratedRegex(@"[\s()\-]")]
    private static partial Regex PhoneSeparators();
}
