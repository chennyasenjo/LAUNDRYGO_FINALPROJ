using LaundryGo.Api.Models;
using Microsoft.AspNetCore.Identity;

namespace LaundryGo.Api.Services;

/// <summary>
/// Stores new password hashes with BCrypt and upgrades existing ASP.NET Identity
/// PBKDF2 hashes after a successful login. BCrypt hashes remain accepted as-is.
/// </summary>
public sealed class BcryptCompatiblePasswordHasher : IPasswordHasher<User>
{
    private const int WorkFactor = 12;
    private readonly PasswordHasher<User> legacyHasher = new();

    public string HashPassword(User user, string password) =>
        BCrypt.Net.BCrypt.HashPassword(password, WorkFactor);

    public PasswordVerificationResult VerifyHashedPassword(User user, string hashedPassword, string providedPassword)
    {
        if (hashedPassword.StartsWith("$2", StringComparison.Ordinal))
        {
            try
            {
                return BCrypt.Net.BCrypt.Verify(providedPassword, hashedPassword)
                    ? PasswordVerificationResult.Success
                    : PasswordVerificationResult.Failed;
            }
            catch (BCrypt.Net.SaltParseException)
            {
                return PasswordVerificationResult.Failed;
            }
        }

        try
        {
            var result = legacyHasher.VerifyHashedPassword(user, hashedPassword, providedPassword);
            return result == PasswordVerificationResult.Failed
                ? result
                : PasswordVerificationResult.SuccessRehashNeeded;
        }
        catch (FormatException)
        {
            return PasswordVerificationResult.Failed;
        }
    }
}
