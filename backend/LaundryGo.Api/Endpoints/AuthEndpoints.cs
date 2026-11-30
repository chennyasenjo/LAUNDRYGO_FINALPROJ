using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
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

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var auth = endpoints.MapGroup("/api/auth").WithTags("Authentication");
        auth.MapPost("/register", RegisterAsync).AllowAnonymous();
        auth.MapPost("/login", LoginAsync).AllowAnonymous();
        auth.MapGet("/me", GetCurrentUser).RequireAuthorization();
        auth.MapPost("/logout", LogoutAsync).RequireAuthorization();
        auth.MapGet("/customer/profile", GetCustomerProfile)
            .RequireAuthorization(policy => policy.RequireRole("customer"));
        auth.MapPatch("/customer/profile", UpdateCustomerProfileAsync)
            .RequireAuthorization(policy => policy.RequireRole("customer"));
        return endpoints;
    }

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

        if (!user.IsActive || passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password)
            == PasswordVerificationResult.Failed)
        {
            return InvalidCredentials();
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
        if (string.IsNullOrWhiteSpace(address) || address.Length > 500)
            errors["address"] = ["Enter an address up to 500 characters."];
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
