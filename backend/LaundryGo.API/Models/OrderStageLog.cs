using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("ORDER_STAGE_LOG")]
public class OrderStageLog
{
    [Key]
    [Column("log_id")]
    public int LogId { get; set; }

    [Column("order_id")]
    public int OrderId { get; set; }

    [Column("stage")]
    public string? Stage { get; set; }

    [Column("updated_by")]
    public int UpdatedBy { get; set; }

    [Column("updated_at")]
    public DateTime? UpdatedAt { get; set; }

    [Column("customer_notified")]
    public bool CustomerNotified { get; set; }

    [ForeignKey(nameof(OrderId))]
    public LaundryOrder? Order { get; set; }

    [ForeignKey(nameof(UpdatedBy))]
    public User? UpdatedByUser { get; set; }
}
