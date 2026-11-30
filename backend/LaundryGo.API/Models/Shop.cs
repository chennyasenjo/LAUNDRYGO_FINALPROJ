using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("SHOP")]
public class Shop
{
    [Key]
    [Column("shop_id")]
    public int ShopId { get; set; }

    [Column("owner_id")]
    public int OwnerId { get; set; }

    [Column("business_name")]
    public string? BusinessName { get; set; }

    [Column("location")]
    public string? Location { get; set; }

    [Column("contact_number")]
    public string? ContactNumber { get; set; }

    [Column("email")]
    public string? Email { get; set; }

    [Column("opening_time")]
    public TimeOnly? OpeningTime { get; set; }

    [Column("closing_time")]
    public TimeOnly? ClosingTime { get; set; }

    [Column("is_online")]
    public bool IsOnline { get; set; }

    [ForeignKey(nameof(OwnerId))]
    public User? Owner { get; set; }
}
