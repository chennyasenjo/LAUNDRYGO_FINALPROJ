using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("USER")]
public class User
{
    [Key]
    [Column("user_id")]
    public int UserId { get; set; }

    [Column("full_name")]
    public string? FullName { get; set; }

    [Column("mobile_number")]
    public string? MobileNumber { get; set; }

    [Column("email")]
    public string? Email { get; set; }

    [Column("password_hash")]
    public string? PasswordHash { get; set; }

    [Column("location")]
    public string? Location { get; set; }

    [Column("avatar_url")]
    public string? AvatarUrl { get; set; }

    [Column("role")]
    public string? Role { get; set; }

    [Column("terms_accepted")]
    public bool TermsAccepted { get; set; }

    [Column("two_factor_enabled")]
    public bool TwoFactorEnabled { get; set; }

    [Column("remember_me")]
    public bool RememberMe { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }
}
