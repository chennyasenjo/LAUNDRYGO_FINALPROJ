using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("LOYALTY_ACCOUNT")]
public class LoyaltyAccount
{
    [Key]
    [Column("loyalty_id")]
    public int LoyaltyId { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("completed_orders")]
    public int CompletedOrders { get; set; }

    [Column("free_washes_earned")]
    public int FreeWashesEarned { get; set; }

    [Column("free_washes_used")]
    public int FreeWashesUsed { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
}
