using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("QR_SCAN")]
public class QrScan
{
    [Key]
    [Column("scan_id")]
    public int ScanId { get; set; }

    [Column("qr_id")]
    public int QrId { get; set; }

    [Column("scanned_by")]
    public int ScannedBy { get; set; }

    [Column("result")]
    public string? Result { get; set; }

    [Column("collected_by")]
    public string? CollectedBy { get; set; }

    [Column("scanned_at")]
    public DateTime? ScannedAt { get; set; }

    [ForeignKey(nameof(QrId))]
    public QrReceipt? QrReceipt { get; set; }

    [ForeignKey(nameof(ScannedBy))]
    public User? ScannedByUser { get; set; }
}
