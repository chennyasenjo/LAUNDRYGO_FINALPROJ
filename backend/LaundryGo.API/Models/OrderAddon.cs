using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo_api.Models;

[Table("ORDER_ADDON")]
[PrimaryKey(nameof(OrderId), nameof(AddonId))]
public class OrderAddon
{
    [Column("order_id")]
    public int OrderId { get; set; }

    [Column("addon_id")]
    public int AddonId { get; set; }

    [Column("loads")]
    public int Loads { get; set; }

    [Column("unit_price")]
    public decimal UnitPrice { get; set; }

    [Column("subtotal")]
    public decimal Subtotal { get; set; }

    [ForeignKey(nameof(OrderId))]
    public LaundryOrder? Order { get; set; }

    [ForeignKey(nameof(AddonId))]
    public Addon? Addon { get; set; }
}
