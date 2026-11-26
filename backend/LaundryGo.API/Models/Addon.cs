using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("ADDON")]
public class Addon
{
    [Key]
    [Column("addon_id")]
    public int AddonId { get; set; }

    [Column("shop_id")]
    public int ShopId { get; set; }

    [Column("name")]
    public string? Name { get; set; }

    [Column("price_per_load")]
    public decimal PricePerLoad { get; set; }

    [Column("is_active")]
    public bool IsActive { get; set; }

    [ForeignKey(nameof(ShopId))]
    public Shop? Shop { get; set; }
}
