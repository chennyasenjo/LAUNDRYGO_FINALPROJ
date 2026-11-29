using System.Data;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static partial class AccountProvisioningEndpoints
{
    public static IEndpointRouteBuilder MapAccountProvisioningEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/api/auth/owner/setup", SetupFirstOwnerAsync)
            .AllowAnonymous()
            .WithTags("Owner Setup");

        var owner = endpoints.MapGroup("/api/owner")
            .WithTags("Owner Account Management")
            .RequireAuthorization("Owner");
        owner.MapGet("/accounts", ListManagedAccountsAsync);
        owner.MapPost("/staff", CreateStaffAsync);
        owner.MapPatch("/accounts/{userId:long}/role", ChangeRoleAsync);
        owner.MapPatch("/accounts/{userId:long}/active", ChangeActiveAsync);
        owner.MapPost("/accounts/{userId:long}/reset-password", ResetPasswordAsync);
        return endpoints;
    }

    private static async Task<IResult> SetupFirstOwnerAsync(
        OwnerSetupRequest request,
        [FromHeader(Name = "X-Owner-Bootstrap-Key")] string? suppliedKey,
        IConfiguration configuration,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var configuredKey = configuration["LaundryGo:OwnerBootstrapKey"];
        if (string.IsNullOrWhiteSpace(configuredKey))
            return Results.Problem("Owner bootstrap is not configured. Set LaundryGo:OwnerBootstrapKey in user-secrets or the deployment environment.", statusCode: StatusCodes.Status503ServiceUnavailable);
        if (!FixedTimeEquals(configuredKey, suppliedKey))
            return Results.Unauthorized();

        var validation = ValidateAccount(request.Name, request.Email, request.Phone, request.Password);
        if (validation.Count > 0)
            return Results.ValidationProblem(validation);

        var email = NormalizeEmail(request.Email);
        var phone = NormalizePhone(request.Phone);
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        if (await db.Users.AnyAsync(user => user.Role.Code == "owner", cancellationToken))
            return Results.Conflict(new { error = "An owner account already exists. Ask an owner to manage accounts." });

        var ownerRole = await db.Roles.SingleOrDefaultAsync(role => role.Code == "owner", cancellationToken);
        if (ownerRole is null)
            return Results.Problem("Owner role is not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var duplicate = await IsDuplicateAsync(db, email, phone, cancellationToken);
        if (duplicate)
            return Results.Conflict(new { error = "An account already uses that email or phone number." });

        var now = DateTimeOffset.UtcNow;
        var user = NewUser(ownerRole.RoleId, request.Name!, email, phone, request.Password!, passwordHasher, now);
        db.Users.Add(user);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            AddAudit(db, user.UserId, user, "account.owner_bootstrapped", now);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception))
        {
            return Results.Conflict(new { error = "An account already uses that email, phone, or owner slot." });
        }

        return Results.Json(ToResponse(user, ownerRole.Code), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> ListManagedAccountsAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var accounts = await db.Users.AsNoTracking()
            .Where(user => user.Role.Code == "staff" || user.Role.Code == "owner")
            .OrderBy(user => user.Role.Code)
            .ThenBy(user => user.FullName)
            .Select(user => new ManagedAccountResponse(
                user.UserId,
                user.FullName,
                user.Email,
                user.Phone,
                user.Role.Code,
                user.IsActive,
                user.CreatedAt))
            .ToListAsync(cancellationToken);
        return Results.Ok(accounts);
    }

    private static async Task<IResult> CreateStaffAsync(
        CreateStaffRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var validation = ValidateAccount(request.Name, request.Email, request.Phone, request.Password);
        if (validation.Count > 0)
            return Results.ValidationProblem(validation);

        var email = NormalizeEmail(request.Email);
        var phone = NormalizePhone(request.Phone);
        if (await IsDuplicateAsync(db, email, phone, cancellationToken))
            return Results.Conflict(new { error = "An account already uses that email or phone number." });

        var staffRole = await db.Roles.SingleOrDefaultAsync(role => role.Code == "staff", cancellationToken);
        if (staffRole is null)
            return Results.Problem("Staff role is not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var now = DateTimeOffset.UtcNow;
        var user = NewUser(staffRole.RoleId, request.Name!, email, phone, request.Password!, passwordHasher, now);
        var actorId = GetActorId(principal);
        db.Users.Add(user);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            AddAudit(db, actorId, user, "account.staff_created", now);
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception))
        {
            return Results.Conflict(new { error = "An account already uses that email or phone number." });
        }

        return Results.Json(ToResponse(user, staffRole.Code), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> ChangeRoleAsync(
        long userId,
        ChangeAccountRoleRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var roleCode = request.Role?.Trim().ToLowerInvariant();
        if (roleCode is not ("staff" or "owner"))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["role"] = ["Role must be staff or owner."] });

        var actorId = GetActorId(principal);
        if (userId == actorId)
            return Results.Conflict(new { error = "You cannot change your own role." });

        var user = await db.Users.Include(account => account.Role)
            .SingleOrDefaultAsync(account => account.UserId == userId, cancellationToken);
        if (user is null || user.Role.Code == "customer")
            return Results.NotFound(new { error = "Managed account not found." });
        if (user.Role.Code == roleCode)
            return Results.Ok(ToResponse(user, user.Role.Code));

        if (user.IsActive && user.Role.Code == "owner" && roleCode != "owner"
            && await db.Users.CountAsync(account => account.IsActive && account.Role.Code == "owner", cancellationToken) <= 1)
            return Results.Conflict(new { error = "There must be at least one active owner." });

        var role = await db.Roles.SingleAsync(item => item.Code == roleCode, cancellationToken);
        var previousRole = user.Role.Code;
        user.RoleId = role.RoleId;
        user.Role = role;
        user.UpdatedAt = DateTimeOffset.UtcNow;
        user.SecurityStamp = Guid.NewGuid();
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = "account.role_changed",
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            BeforeJson = JsonSerializer.Serialize(new { role = previousRole }),
            AfterJson = JsonSerializer.Serialize(new { role = role.Code }),
            CreatedAt = user.UpdatedAt,
        });

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Results.Conflict(new { error = "This account changed at the same time. Refresh and try again." });
        }

        return Results.Ok(ToResponse(user, role.Code));
    }

    private static async Task<IResult> ChangeActiveAsync(
        long userId,
        ChangeAccountActiveRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var actorId = GetActorId(principal);
        if (userId == actorId && !request.IsActive)
            return Results.Conflict(new { error = "You cannot deactivate your own account." });

        var user = await db.Users.Include(account => account.Role)
            .SingleOrDefaultAsync(account => account.UserId == userId, cancellationToken);
        if (user is null || user.Role.Code == "customer")
            return Results.NotFound(new { error = "Managed account not found." });
        if (user.IsActive == request.IsActive)
            return Results.Ok(ToResponse(user, user.Role.Code));

        if (!request.IsActive && user.Role.Code == "owner"
            && await db.Users.CountAsync(account => account.IsActive && account.Role.Code == "owner", cancellationToken) <= 1)
            return Results.Conflict(new { error = "There must be at least one active owner." });

        user.IsActive = request.IsActive;
        user.UpdatedAt = DateTimeOffset.UtcNow;
        user.SecurityStamp = Guid.NewGuid();
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = request.IsActive ? "account.activated" : "account.deactivated",
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            AfterJson = JsonSerializer.Serialize(new { user.IsActive }),
            CreatedAt = user.UpdatedAt,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToResponse(user, user.Role.Code));
    }

    private static async Task<IResult> ResetPasswordAsync(
        long userId,
        ResetAccountPasswordRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken)
    {
        var validation = ValidatePassword(request.Password);
        if (validation is not null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["password"] = [validation] });

        var user = await db.Users.Include(account => account.Role)
            .SingleOrDefaultAsync(account => account.UserId == userId, cancellationToken);
        if (user is null || user.Role.Code == "customer")
            return Results.NotFound(new { error = "Managed account not found." });

        var now = DateTimeOffset.UtcNow;
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password!);
        user.UpdatedAt = now;
        user.SecurityStamp = Guid.NewGuid();
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = GetActorId(principal),
            ActionCode = "account.password_reset",
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.NoContent();
    }

    private static User NewUser(
        int roleId,
        string name,
        string? email,
        string? phone,
        string password,
        IPasswordHasher<User> hasher,
        DateTimeOffset now)
    {
        var user = new User
        {
            RoleId = roleId,
            FullName = name.Trim(),
            Email = email,
            Phone = phone,
            PasswordHash = string.Empty,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
        };
        user.PasswordHash = hasher.HashPassword(user, password);
        return user;
    }

    private static async Task<bool> IsDuplicateAsync(
        LaundryGoDbContext db,
        string? email,
        string? phone,
        CancellationToken cancellationToken) => await db.Users.AnyAsync(user =>
            (email != null && user.Email == email) || (phone != null && user.Phone == phone), cancellationToken);

    private static Dictionary<string, string[]> ValidateAccount(string? name, string? email, string? phone, string? password)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 120)
            errors["name"] = ["Enter a name up to 120 characters."];

        var normalizedEmail = NormalizeEmail(email);
        var normalizedPhone = NormalizePhone(phone);
        if (normalizedEmail is null && normalizedPhone is null)
            errors["email"] = ["Enter an email address or phone number."];
        else if (normalizedEmail is not null && (!System.Net.Mail.MailAddress.TryCreate(normalizedEmail, out var parsed) || parsed.Address != normalizedEmail))
            errors["email"] = ["Enter a valid email address."];
        if (normalizedEmail is { Length: > 254 })
            errors["email"] = ["Email address must be 254 characters or fewer."];
        if (normalizedPhone is { Length: > 32 } || (normalizedPhone is not null && !PhonePattern().IsMatch(normalizedPhone)))
            errors["phone"] = ["Enter a valid phone number."];

        var passwordError = ValidatePassword(password);
        if (passwordError is not null) errors["password"] = [passwordError];
        return errors;
    }

    private static string? ValidatePassword(string? password) =>
        string.IsNullOrEmpty(password) || password.Length < 8 || password.Length > 128
            || !password.Any(char.IsLower) || !password.Any(char.IsUpper) || !password.Any(char.IsDigit)
            ? "Use 8–128 characters with an uppercase letter, lowercase letter, and number."
            : null;

    private static string? NormalizeEmail(string? email) =>
        string.IsNullOrWhiteSpace(email) ? null : email.Trim().ToLowerInvariant();

    private static string? NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return null;
        var normalized = PhoneSeparators().Replace(phone.Trim(), "");
        if (normalized.StartsWith("+63", StringComparison.Ordinal)) normalized = "0" + normalized[3..];
        return normalized;
    }

    private static bool FixedTimeEquals(string expected, string? supplied)
    {
        if (string.IsNullOrEmpty(supplied)) return false;
        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        var suppliedBytes = Encoding.UTF8.GetBytes(supplied);
        return expectedBytes.Length == suppliedBytes.Length
            && CryptographicOperations.FixedTimeEquals(expectedBytes, suppliedBytes);
    }

    private static void AddAudit(LaundryGoDbContext db, long actorId, User user, string action, DateTimeOffset now)
    {
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = action,
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            CreatedAt = now,
        });
    }

    private static ManagedAccountResponse ToResponse(User user, string role) =>
        new(user.UserId, user.FullName, user.Email, user.Phone, role, user.IsActive, user.CreatedAt);

    private static long GetActorId(ClaimsPrincipal principal) =>
        long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? id
            : throw new InvalidOperationException("Authenticated account ID is missing.");

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.GetBaseException() is SqlException { Number: 2601 or 2627 };

    [GeneratedRegex(@"^[+]?\d{7,16}$")]
    private static partial Regex PhonePattern();

    [GeneratedRegex(@"[\s()\-]")]
    private static partial Regex PhoneSeparators();
}
