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
    private const string ResetCodeMessage = "If the account and selected contact method match, a verification code will be sent.";

    private sealed record ChangeCustomerPasswordRequest(string? CurrentPassword, string? NewPassword, string? ConfirmPassword);

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var auth = endpoints.MapGroup("/api/auth").WithTags("Authentication");
        auth.MapPost("/register", RegisterAsync).AllowAnonymous();
        auth.MapPost("/login", LoginAsync).AllowAnonymous();
        auth.MapPost("/password-reset/request", RequestPasswordResetAsync)
            .AllowAnonymous()
            .RequireRateLimiting("password-reset");
        auth.MapPost("/password-reset/complete", CompletePasswordResetAsync)
            .AllowAnonymous()
            .RequireRateLimiting("password-reset");
        auth.MapGet("/me", GetCurrentUser).RequireAuthorization();
        auth.MapPatch("/profile", UpdateOwnProfileAsync)
            .RequireAuthorization(policy => policy.RequireRole("owner", "staff"));
        auth.MapPost("/logout", LogoutAsync).RequireAuthorization();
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

        var user = await db.Users.Include(item => item.Role)
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive && item.Role.Code == "customer", cancellationToken);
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
        var channel = request.Channel?.Trim().ToLowerInvariant();
        if (channel is not ("email" or "sms"))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["channel"] = ["Choose email or SMS."] });

        var pepper = configuration["PasswordReset:CodePepper"];
        if (string.IsNullOrWhiteSpace(pepper) || Encoding.UTF8.GetByteCount(pepper) < 32 || !delivery.IsConfigured(channel))
            return Results.Problem("Password reset delivery is not configured. Contact the administrator.", statusCode: StatusCodes.Status503ServiceUnavailable);

        var rawIdentifier = request.Identifier?.Trim();
        if (string.IsNullOrWhiteSpace(rawIdentifier) || rawIdentifier.Length > 254)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["identifier"] = ["Enter the email address or phone number on the account."] });

        var identifier = NormalizeIdentifier(rawIdentifier);
        var user = channel == "email"
            ? await db.Users.SingleOrDefaultAsync(item => item.Email == identifier && item.IsActive, cancellationToken)
            : await db.Users.SingleOrDefaultAsync(item => item.Phone == identifier && item.IsActive, cancellationToken);
        if (user is null)
            return Results.Ok(new { message = ResetCodeMessage });

        var destination = channel == "email" ? user.Email : user.Phone;
        if (string.IsNullOrWhiteSpace(destination))
            return Results.Ok(new { message = ResetCodeMessage });

        var now = DateTimeOffset.UtcNow;
        var reset = await db.PasswordResetTokens.SingleOrDefaultAsync(item => item.UserId == user.UserId, cancellationToken);
        if (reset is not null && now - reset.LastSentAt < TimeSpan.FromSeconds(ResetCodeCooldownSeconds))
            return Results.Ok(new { message = ResetCodeMessage });

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6", System.Globalization.CultureInfo.InvariantCulture);
        var salt = RandomNumberGenerator.GetBytes(16);
        if (reset is null)
        {
            reset = new PasswordResetToken
            {
                UserId = user.UserId,
                Channel = channel,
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
            reset.Channel = channel;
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
            await delivery.SendAsync(channel, destination, code, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            loggerFactory.CreateLogger("PasswordReset").LogError(exception, "Password reset code delivery failed for channel {Channel}.", channel);
            try
            {
                db.PasswordResetTokens.Remove(reset);
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException cleanupException)
            {
                loggerFactory.CreateLogger("PasswordReset").LogError(cleanupException, "Could not remove an undelivered password reset code.");
            }
            return Results.Problem("We couldn't send the verification code. Check the delivery provider settings and try again.", statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        return Results.Ok(new { message = ResetCodeMessage });
    }

    private static async Task<IResult> CompletePasswordResetAsync(
        CompletePasswordResetRequest request,
        IConfiguration configuration,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var channel = request.Channel?.Trim().ToLowerInvariant();
        if (channel is not ("email" or "sms"))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["channel"] = ["Choose email or SMS."] });
        if (request.Code is not { Length: 6 } code || !code.All(char.IsDigit))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["code"] = ["Enter the 6-digit verification code."] });
        if (!PasswordMeetsRequirements(request.NewPassword))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["newPassword"] = ["Use 8–128 characters with an uppercase letter, lowercase letter, and number."] });
        if (string.IsNullOrWhiteSpace(request.Identifier) || request.Identifier.Trim().Length > 254)
            return InvalidResetCode();

        var pepper = configuration["PasswordReset:CodePepper"];
        if (string.IsNullOrWhiteSpace(pepper) || Encoding.UTF8.GetByteCount(pepper) < 32)
            return Results.Problem("Password reset is not configured. Contact the administrator.", statusCode: StatusCodes.Status503ServiceUnavailable);

        var identifier = NormalizeIdentifier(request.Identifier);
        var user = channel == "email"
            ? await db.Users.Include(item => item.Role).SingleOrDefaultAsync(item => item.Email == identifier && item.IsActive, cancellationToken)
            : await db.Users.Include(item => item.Role).SingleOrDefaultAsync(item => item.Phone == identifier && item.IsActive, cancellationToken);
        if (user is null)
            return InvalidResetCode();

        var reset = await db.PasswordResetTokens.SingleOrDefaultAsync(item => item.UserId == user.UserId, cancellationToken);
        var now = DateTimeOffset.UtcNow;
        if (reset is null || reset.Channel != channel || reset.ExpiresAt <= now || reset.Attempts >= MaxResetAttempts)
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

        var customerRole = await db.Roles.SingleOrDefaultAsync(role => role.Code == "customer", cancellationToken);
        if (customerRole is null)
            return Results.Problem("Customer role is not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var now = DateTimeOffset.UtcNow;
        var user = new User
        {
            RoleId = customerRole.RoleId,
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

        return Results.Json(ToResponse(user, customerRole.Code), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        HttpContext httpContext,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Identifier) || string.IsNullOrEmpty(request.Password))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["credentials"] = ["Enter your email or phone number and password."],
            });
        }

        var identifier = NormalizeIdentifier(request.Identifier);
        var user = await db.Users.Include(account => account.Role).SingleOrDefaultAsync(account =>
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

        // Existing accounts were created with bcrypt. Upgrade a verified legacy hash
        // to the current ASP.NET Identity format during this successful login.
        if (passwordResult == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            user.UpdatedAt = DateTimeOffset.UtcNow;
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role.Code),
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

        return Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> GetCurrentUser(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(id, out var userId))
            return Results.Unauthorized();

        var user = await db.Users.AsNoTracking().Include(item => item.Role)
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive, cancellationToken);
        return user is null ? Results.Unauthorized() : Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> GetCustomerProfile(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users.AsNoTracking().Include(item => item.Role)
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive && item.Role.Code == "customer", cancellationToken);
        return user is null ? Results.NotFound(new { error = "Customer account not found." }) : Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> UpdateCustomerProfileAsync(
        UpdateCustomerProfileRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users.Include(item => item.Role)
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive && item.Role.Code == "customer", cancellationToken);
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
        return Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> UpdateOwnProfileAsync(
        UpdateOwnProfileRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();
        var user = await db.Users.Include(item => item.Role)
            .SingleOrDefaultAsync(item => item.UserId == userId && item.IsActive
                && (item.Role.Code == "owner" || item.Role.Code == "staff"), cancellationToken);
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
        return Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> LogoutAsync(
        HttpContext httpContext,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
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
            await db.SaveChangesAsync(cancellationToken);
        }

        await httpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Results.NoContent();
    }

    private static IResult InvalidCredentials() =>
        Results.Json(new { error = "Invalid email/phone or password." }, statusCode: StatusCodes.Status401Unauthorized);

    private static PasswordVerificationResult VerifyPassword(
        User user,
        IPasswordHasher<User> passwordHasher,
        string password)
    {
        if (user.PasswordHash.StartsWith("$2", StringComparison.Ordinal))
        {
            try
            {
                return BCrypt.Net.BCrypt.Verify(password, user.PasswordHash)
                    ? PasswordVerificationResult.SuccessRehashNeeded
                    : PasswordVerificationResult.Failed;
            }
            catch (BCrypt.Net.SaltParseException)
            {
                return PasswordVerificationResult.Failed;
            }
        }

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
        new(user.UserId, user.FullName, user.Email, user.Phone, role, user.Address, user.CreatedAt);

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
