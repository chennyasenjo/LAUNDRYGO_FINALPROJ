using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.Sqlite;

namespace LaundryGo.API.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    IConfiguration configuration,
    IHttpClientFactory httpClientFactory,
    ILogger<AuthController> logger) : ControllerBase
{
    private const int PasswordIterations = 210_000;
    private const int ResetCodeLifetimeMinutes = 10;
    private const int ResetCodeCooldownSeconds = 60;
    private const int MaxResetAttempts = 5;

    private string ConnectionString =>
        configuration.GetConnectionString("AuthDatabase")
        ?? throw new InvalidOperationException("Auth database connection is not configured.");

    [EnableRateLimiting("auth")]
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

    [EnableRateLimiting("auth")]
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

    [EnableRateLimiting("auth")]
    [HttpPost("password-reset/request")]
    public async Task<IActionResult> RequestPasswordReset(ResetRequest request)
    {
        var channel = request.Channel.Trim().ToLowerInvariant();
        if (channel is not ("email" or "sms"))
            return BadRequest(new { message = "Choose email or SMS." });

        if (!IsDeliveryConfigured(channel)
            || string.IsNullOrWhiteSpace(configuration["PasswordReset:CodePepper"])
            || configuration["PasswordReset:CodePepper"]!.Length < 32)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "Password reset delivery is not configured yet. Contact the administrator."
            });

        var identifier = NormalizeIdentifier(request.Identifier);
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.OpenAsync();
        await using var findAccount = connection.CreateCommand();
        findAccount.CommandText = """
            SELECT UserId, Email, MobileNumber
            FROM Accounts
            WHERE Email = $identifier COLLATE NOCASE OR MobileNumber = $identifier
            LIMIT 1;
            """;
        findAccount.Parameters.AddWithValue("$identifier", identifier);
        await using var reader = await findAccount.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
            return Ok(new { message = "If the account and selected contact method match, a verification code will be sent." });

        var userId = reader.GetInt64(0);
        var destination = channel == "email" ? reader.GetString(1) : reader.GetString(2);
        await reader.DisposeAsync();

        var now = DateTimeOffset.UtcNow;
        var nowUnix = now.ToUnixTimeSeconds();
        var codeSalt = RandomNumberGenerator.GetBytes(16);
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        var codeHash = HashResetCode(userId, code, codeSalt);

        using var transaction = connection.BeginTransaction();
        await using (var cooldown = connection.CreateCommand())
        {
            cooldown.Transaction = transaction;
            cooldown.CommandText = "SELECT LastSentAt FROM PasswordResetCodes WHERE UserId = $userId;";
            cooldown.Parameters.AddWithValue("$userId", userId);
            var lastSentAt = await cooldown.ExecuteScalarAsync();
            if (lastSentAt is not null && lastSentAt is not DBNull
                && nowUnix - Convert.ToInt64(lastSentAt, CultureInfo.InvariantCulture) < ResetCodeCooldownSeconds)
            {
                await transaction.RollbackAsync();
                return Ok(new { message = "If the account and selected contact method match, a verification code will be sent." });
            }
        }

        await using (var saveCode = connection.CreateCommand())
        {
            saveCode.Transaction = transaction;
            saveCode.CommandText = """
                INSERT INTO PasswordResetCodes (UserId, Channel, CodeSalt, CodeHash, ExpiresAt, LastSentAt, Attempts)
                VALUES ($userId, $channel, $salt, $hash, $expiresAt, $sentAt, 0)
                ON CONFLICT(UserId) DO UPDATE SET
                    Channel = excluded.Channel,
                    CodeSalt = excluded.CodeSalt,
                    CodeHash = excluded.CodeHash,
                    ExpiresAt = excluded.ExpiresAt,
                    LastSentAt = excluded.LastSentAt,
                    Attempts = 0;
                """;
            saveCode.Parameters.AddWithValue("$userId", userId);
            saveCode.Parameters.AddWithValue("$channel", channel);
            saveCode.Parameters.AddWithValue("$salt", Convert.ToBase64String(codeSalt));
            saveCode.Parameters.AddWithValue("$hash", codeHash);
            saveCode.Parameters.AddWithValue("$expiresAt", now.AddMinutes(ResetCodeLifetimeMinutes).ToUnixTimeSeconds());
            saveCode.Parameters.AddWithValue("$sentAt", nowUnix);
            await saveCode.ExecuteNonQueryAsync();
        }
        await transaction.CommitAsync();

        try
        {
            await SendResetCodeAsync(channel, destination, code);
        }
        catch (Exception exception) when (
            exception is SmtpException
            or HttpRequestException
            or FormatException
            or ArgumentException)
        {
            logger.LogError(exception, "Password reset code delivery failed for channel {Channel}.", channel);
            await DeleteResetCodeAsync(userId);
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "We couldn't send the verification code. Check the delivery provider settings and try again."
            });
        }

        return Ok(new { message = "If the account and selected contact method match, a verification code will be sent." });
    }

    [EnableRateLimiting("auth")]
    [HttpPost("password-reset/complete")]
    public async Task<IActionResult> CompletePasswordReset(CompleteResetRequest request)
    {
        if (request.Code.Length != 6 || !request.Code.All(char.IsDigit))
            return BadRequest(new { message = "Enter the 6-digit verification code." });
        if (!IsValidPassword(request.NewPassword))
            return BadRequest(new { message = "Password must be at least 8 characters and include upper case, lower case, and a number." });

        var identifier = NormalizeIdentifier(request.Identifier);
        var channel = request.Channel.Trim().ToLowerInvariant();
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.OpenAsync();
        using var transaction = connection.BeginTransaction();

        await using var lookup = connection.CreateCommand();
        lookup.Transaction = transaction;
        lookup.CommandText = """
            SELECT a.UserId, r.CodeSalt, r.CodeHash, r.ExpiresAt, r.Attempts, r.Channel
            FROM Accounts a
            JOIN PasswordResetCodes r ON r.UserId = a.UserId
            WHERE (a.Email = $identifier COLLATE NOCASE OR a.MobileNumber = $identifier)
              AND r.Channel = $channel;
            """;
        lookup.Parameters.AddWithValue("$identifier", identifier);
        lookup.Parameters.AddWithValue("$channel", channel);
        await using var reader = await lookup.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
        {
            await reader.DisposeAsync();
            await transaction.RollbackAsync();
            return BadRequest(new { message = "The code is invalid or expired. Request a new code and try again." });
        }

        var userId = reader.GetInt64(0);
        var codeSalt = Convert.FromBase64String(reader.GetString(1));
        var expectedHash = reader.GetString(2);
        var expiresAt = reader.GetInt64(3);
        var attempts = reader.GetInt32(4);
        await reader.DisposeAsync();

        if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() > expiresAt || attempts >= MaxResetAttempts)
        {
            await DeleteResetCodeAsync(connection, transaction, userId);
            await transaction.CommitAsync();
            return BadRequest(new { message = "The code is invalid or expired. Request a new code and try again." });
        }

        var actualHash = HashResetCode(userId, request.Code, codeSalt);
        if (!CryptographicOperations.FixedTimeEquals(
                Convert.FromHexString(expectedHash),
                Convert.FromHexString(actualHash)))
        {
            await using var increment = connection.CreateCommand();
            increment.Transaction = transaction;
            increment.CommandText = "UPDATE PasswordResetCodes SET Attempts = Attempts + 1 WHERE UserId = $userId;";
            increment.Parameters.AddWithValue("$userId", userId);
            await increment.ExecuteNonQueryAsync();
            await transaction.CommitAsync();
            return BadRequest(new { message = "The code is invalid or expired. Request a new code and try again." });
        }

        var passwordSalt = RandomNumberGenerator.GetBytes(16);
        var passwordHash = HashPassword(request.NewPassword, passwordSalt, PasswordIterations);
        await using (var updatePassword = connection.CreateCommand())
        {
            updatePassword.Transaction = transaction;
            updatePassword.CommandText = """
                UPDATE Accounts SET PasswordSalt = $salt, PasswordHash = $hash WHERE UserId = $userId;
                """;
            updatePassword.Parameters.AddWithValue("$salt", Convert.ToBase64String(passwordSalt));
            updatePassword.Parameters.AddWithValue("$hash", Convert.ToBase64String(passwordHash));
            updatePassword.Parameters.AddWithValue("$userId", userId);
            await updatePassword.ExecuteNonQueryAsync();
        }
        await DeleteResetCodeAsync(connection, transaction, userId);
        await transaction.CommitAsync();

        return Ok(new { message = "Password reset successfully. You can now sign in." });
    }

    private bool IsDeliveryConfigured(string channel)
    {
        return channel == "email"
            ? !string.IsNullOrWhiteSpace(configuration["Email:SmtpHost"])
                && !string.IsNullOrWhiteSpace(configuration["Email:FromAddress"])
            : !string.IsNullOrWhiteSpace(configuration["Twilio:AccountSid"])
                && !string.IsNullOrWhiteSpace(configuration["Twilio:AuthToken"])
                && !string.IsNullOrWhiteSpace(configuration["Twilio:FromNumber"]);
    }

    private async Task SendResetCodeAsync(string channel, string destination, string code)
    {
        var body = $"Your LaundryGo password reset code is {code}. It expires in {ResetCodeLifetimeMinutes} minutes.";
        if (channel == "email")
        {
            var host = configuration["Email:SmtpHost"]!;
            var from = configuration["Email:FromAddress"]!;
            var port = int.TryParse(configuration["Email:SmtpPort"], out var configuredPort) ? configuredPort : 587;
            using var message = new MailMessage(from, destination)
            {
                Subject = "LaundryGo password reset code",
                Body = body,
                IsBodyHtml = false
            };
            using var smtp = new SmtpClient(host, port)
            {
                EnableSsl = !bool.TryParse(configuration["Email:EnableSsl"], out var enableSsl) || enableSsl,
                DeliveryMethod = SmtpDeliveryMethod.Network,
                UseDefaultCredentials = false
            };
            var username = configuration["Email:SmtpUsername"];
            var password = configuration["Email:SmtpPassword"];
            if (!string.IsNullOrWhiteSpace(username))
                smtp.Credentials = new NetworkCredential(username, password);
            await smtp.SendMailAsync(message);
            return;
        }

        var accountSid = configuration["Twilio:AccountSid"]!;
        var token = configuration["Twilio:AuthToken"]!;
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"https://api.twilio.com/2010-04-01/Accounts/{Uri.EscapeDataString(accountSid)}/Messages.json")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["To"] = destination,
                ["From"] = configuration["Twilio:FromNumber"]!,
                ["Body"] = body
            })
        };
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue(
            "Basic",
            Convert.ToBase64String(Encoding.UTF8.GetBytes($"{accountSid}:{token}")));
        using var response = await httpClientFactory.CreateClient().SendAsync(request);
        response.EnsureSuccessStatusCode();
    }

    private async Task DeleteResetCodeAsync(long userId)
    {
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.OpenAsync();
        using var transaction = connection.BeginTransaction();
        await DeleteResetCodeAsync(connection, transaction, userId);
        await transaction.CommitAsync();
    }

    private static async Task DeleteResetCodeAsync(SqliteConnection connection, SqliteTransaction transaction, long userId)
    {
        await using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "DELETE FROM PasswordResetCodes WHERE UserId = $userId;";
        command.Parameters.AddWithValue("$userId", userId);
        await command.ExecuteNonQueryAsync();
    }

    private string HashResetCode(long userId, string code, byte[] salt)
    {
        var pepper = configuration["PasswordReset:CodePepper"]
            ?? throw new InvalidOperationException("Password reset code pepper is not configured.");
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(pepper));
        var payload = Encoding.UTF8.GetBytes($"{userId}:{Convert.ToBase64String(salt)}:{code}");
        return Convert.ToHexString(hmac.ComputeHash(payload));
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

public sealed record ResetRequest(
    [Required, StringLength(100)] string Identifier,
    [Required, StringLength(10)] string Channel);

public sealed record CompleteResetRequest(
    [Required, StringLength(100)] string Identifier,
    [Required, StringLength(10)] string Channel,
    [Required, StringLength(6, MinimumLength = 6)] string Code,
    [Required, StringLength(64, MinimumLength = 8)] string NewPassword);
