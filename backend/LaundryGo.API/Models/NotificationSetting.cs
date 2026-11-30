using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("NOTIFICATION_SETTING")]
public class NotificationSetting
{
    [Key]
    [Column("setting_id")]
    public int SettingId { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("order_alerts")]
    public bool OrderAlerts { get; set; }

    [Column("payment_reminders")]
    public bool PaymentReminders { get; set; }

    [Column("promo_alerts")]
    public bool PromoAlerts { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
}
