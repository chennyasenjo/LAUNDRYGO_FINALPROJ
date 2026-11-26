using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("SERVICE")]
public class Service
{
    [Key]
    [Column("service_id")]
    public int ServiceId { get; set; }

    [Column("shop_id")]
    public int ShopId { get; set; }

    [Column("name")]
    public string? Name { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("price_per_kg")]
    public decimal PricePerKg { get; set; }

    [Column("photo_url")]
    public string? PhotoUrl { get; set; }

    [Column("est_turnaround_hours")]
    public int? EstTurnaroundHours { get; set; }

    [Column("is_active")]
    public bool IsActive { get; set; }

    [ForeignKey(nameof(ShopId))]
    public Shop? Shop { get; set; }
}
