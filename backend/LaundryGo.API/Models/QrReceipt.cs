using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("QR_RECEIPT")]
public class QrReceipt
{
    [Key]
    [Column("qr_id")]
    public int QrId { get; set; }

    [Column("order_id")]
    public int OrderId { get; set; }

    [Column("qr_code")]
    public string? QrCode { get; set; }

    [Column("status")]
    public string? Status { get; set; }

    [Column("is_one_time_use")]
    public bool IsOneTimeUse { get; set; }

    [Column("generated_at")]
    public DateTime? GeneratedAt { get; set; }

    [Column("used_at")]
    public DateTime? UsedAt { get; set; }

    [ForeignKey(nameof(OrderId))]
    public LaundryOrder? Order { get; set; }
}
