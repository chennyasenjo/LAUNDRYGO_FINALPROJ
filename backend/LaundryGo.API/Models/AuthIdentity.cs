using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("AUTH_IDENTITY")]
public class AuthIdentity
{
    [Key]
    [Column("identity_id")]
    public int IdentityId { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("provider")]
    public string? Provider { get; set; }

    [Column("provider_uid")]
    public string? ProviderUid { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
}
