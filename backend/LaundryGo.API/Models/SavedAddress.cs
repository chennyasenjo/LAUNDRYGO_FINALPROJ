using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("SAVED_ADDRESS")]
public class SavedAddress
{
    [Key]
    [Column("address_id")]
    public int AddressId { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("label")]
    public string? Label { get; set; }

    [Column("address_line")]
    public string? AddressLine { get; set; }

    [Column("city")]
    public string? City { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
}
