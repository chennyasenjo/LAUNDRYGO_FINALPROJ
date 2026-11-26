using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("PAYMENT")]
public class Payment
{
    [Key]
    [Column("payment_id")]
    public int PaymentId { get; set; }

    [Column("order_id")]
    public int OrderId { get; set; }

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("method")]
    public string? Method { get; set; }

    [Column("status")]
    public string? Status { get; set; }

    [Column("reference_no")]
    public string? ReferenceNo { get; set; }

    [Column("payment_link_or_qr")]
    public string? PaymentLinkOrQr { get; set; }

    [Column("paid_at")]
    public DateTime? PaidAt { get; set; }

    [Column("confirmed_by")]
    public int? ConfirmedBy { get; set; }

    [ForeignKey(nameof(OrderId))]
    public LaundryOrder? Order { get; set; }

    [ForeignKey(nameof(ConfirmedBy))]
    public User? ConfirmedByUser { get; set; }
}
