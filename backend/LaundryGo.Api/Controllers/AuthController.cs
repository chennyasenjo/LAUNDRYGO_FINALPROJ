using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Security.Cryptography;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.Sqlite;

namespace LaundryGo.API.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public sealed class AuthController(
    IConfiguration configuration
) : ControllerBase
{
    private const int PasswordIterations = 210_000;

    private string ConnectionString =>
        configuration.GetConnectionString("AuthDatabase")
        ?? throw new InvalidOperationException("Auth database connection is not configured.");

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var phone = NormalizePhone(request.Phone);
        if (!new EmailAddressAttribute().IsValid(email))
            return BadRequest(new { message = "Enter a valid email address." });
        if (phone is null)
            return BadRequest(new { message = "Enter a valid Philippine mobile number." });
        if (!IsValidPassword(request.Password))
            return BadRequest(new { message = "Password must be at least 8 characters and include upper case, lower case, and a number." });

        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = HashPassword(request.Password, salt, PasswordIterations);
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = """
            INSERT INTO Accounts (FullName, Email, MobileNumber, PasswordSalt, PasswordHash, Location, CreatedAt)
            VALUES ($name, $email, $phone, $salt, $hash, $location, $createdAt);
            SELECT last_insert_rowid();
            """;
        command.Parameters.AddWithValue("$name", request.Name.Trim());
        command.Parameters.AddWithValue("$email", email);
        command.Parameters.AddWithValue("$phone", phone);
        command.Parameters.AddWithValue("$salt", Convert.ToBase64String(salt));
        command.Parameters.AddWithValue("$hash", Convert.ToBase64String(hash));
        command.Parameters.AddWithValue("$location", request.Address.Trim());
        command.Parameters.AddWithValue("$createdAt", DateTimeOffset.UtcNow.ToString("O"));

        try
        {
            var userId = (long)(await command.ExecuteScalarAsync()
                ?? throw new InvalidOperationException("Account insert did not return an ID."));
            return Ok(new { id = userId, name = request.Name.Trim(), email, phone, address = request.Address.Trim() });
        }
        catch (SqliteException exception) when (exception.SqliteErrorCode == 19)
        {
            return Conflict(new { message = "An account with this email or mobile number already exists." });
        }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var identifier = NormalizeIdentifier(request.Identifier);
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT UserId, FullName, Email, MobileNumber, PasswordSalt, PasswordHash, Location
            FROM Accounts
            WHERE Email = $identifier COLLATE NOCASE OR MobileNumber = $identifier
            LIMIT 1;
            """;
        command.Parameters.AddWithValue("$identifier", identifier);
        await using var reader = await command.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
            return Unauthorized(new { message = "Email/phone or password is incorrect." });

        var salt = Convert.FromBase64String(reader.GetString(4));
        var storedHash = Convert.FromBase64String(reader.GetString(5));
        var computedHash = HashPassword(request.Password, salt, PasswordIterations);
        if (!CryptographicOperations.FixedTimeEquals(storedHash, computedHash))
            return Unauthorized(new { message = "Email/phone or password is incorrect." });

        var account = new
        {
            id = reader.GetInt64(0),
            name = reader.GetString(1),
            email = reader.GetString(2),
            phone = reader.GetString(3),
            address = reader.GetString(6)
        };
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, account.id.ToString(CultureInfo.InvariantCulture)),
            new Claim(ClaimTypes.Name, account.name),
            new Claim(ClaimTypes.Email, account.email),
            new Claim("phone", account.phone),
            new Claim("address", account.address)
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = request.RememberMe });
        return Ok(account);
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult GetCurrentCustomer()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null || !long.TryParse(userId, out var id))
            return Unauthorized(new { message = "Sign in to continue." });
        return Ok(new
        {
            id,
            name = User.FindFirstValue(ClaimTypes.Name) ?? "Customer",
            email = User.FindFirstValue(ClaimTypes.Email) ?? "",
            phone = User.FindFirstValue("phone") ?? "",
            address = User.FindFirstValue("address") ?? ""
        });
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok(new { message = "Signed out." });
    }

    private static byte[] HashPassword(string password, byte[] salt, int iterations) =>
        Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, 32);

    private static bool IsValidPassword(string password) =>
        password.Length >= 8
        && password.Any(char.IsLower)
        && password.Any(char.IsUpper)
        && password.Any(char.IsDigit);

    private static string NormalizeIdentifier(string value)
    {
        var identifier = value.Trim();
        if (identifier.Contains('@'))
            return identifier.ToLowerInvariant();
        return NormalizePhone(identifier) ?? identifier;
    }

    private static string? NormalizePhone(string value)
    {
        var digits = new string(value.Where(char.IsDigit).ToArray());
        if (digits.StartsWith("09", StringComparison.Ordinal) && digits.Length == 11)
            return $"+63{digits[1..]}";
        if (digits.StartsWith("639", StringComparison.Ordinal) && digits.Length == 12)
            return $"+{digits}";
        if (digits.StartsWith("63", StringComparison.Ordinal) && digits.Length == 12)
            return $"+{digits}";
        return null;
    }
}

public sealed record RegisterRequest(
    [Required, StringLength(60, MinimumLength = 2)] string Name,
    [Required, EmailAddress, StringLength(100)] string Email,
    [Required, StringLength(20)] string Phone,
    [Required, StringLength(64, MinimumLength = 8)] string Password,
    [Required, StringLength(120, MinimumLength = 5)] string Address);

public sealed record LoginRequest(
    [Required, StringLength(100)] string Identifier,
    [Required, StringLength(64)] string Password,
    bool RememberMe = false);
