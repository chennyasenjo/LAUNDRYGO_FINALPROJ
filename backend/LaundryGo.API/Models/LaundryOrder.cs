using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using LaundryGo.Api.Models;

namespace LaundryGo_api.Models;

[Table("LAUNDRY_ORDER")]
public class LaundryOrder
{
    [Key]
    [Column("order_id")]
    public int OrderId { get; set; }

    [Column("order_code")]
    public string? OrderCode { get; set; }

    [Column("shop_id")]
    public int ShopId { get; set; }

    [Column("customer_id")]
    public int? CustomerId { get; set; }

    [Column("walkin_name")]
    public string? WalkinName { get; set; }

    [Column("walkin_contact")]
    public string? WalkinContact { get; set; }

    [Column("service_id")]
    public int ServiceId { get; set; }

    [Column("promo_id")]
    public int? PromoId { get; set; }

    [Column("source")]
    public string? Source { get; set; }

    [Column("dropoff_date")]
    public DateOnly? DropoffDate { get; set; }

    [Column("dropoff_time")]
    public TimeOnly? DropoffTime { get; set; }

    [Column("est_weight_kg")]
    public decimal? EstWeightKg { get; set; }

    [Column("bags_items")]
    public int? BagsItems { get; set; }

    [Column("special_instructions")]
    public string? SpecialInstructions { get; set; }

    [Column("fulfillment_option")]
    public string? FulfillmentOption { get; set; }

    [Column("preferred_payment")]
    public string? PreferredPayment { get; set; }

    [Column("rate_applied")]
    public decimal? RateApplied { get; set; }

    [Column("addons_total")]
    public decimal? AddonsTotal { get; set; }

    [Column("discount_amount")]
    public decimal? DiscountAmount { get; set; }

    [Column("est_total")]
    public decimal? EstTotal { get; set; }

    [Column("final_weight_kg")]
    public decimal? FinalWeightKg { get; set; }

    [Column("final_total")]
    public decimal? FinalTotal { get; set; }

    [Column("booking_status")]
    public string? BookingStatus { get; set; }

    [Column("rejection_reason")]
    public string? RejectionReason { get; set; }

    [Column("current_stage")]
    public string? CurrentStage { get; set; }

    [Column("payment_status")]
    public string? PaymentStatus { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    [Column("accepted_at")]
    public DateTime? AcceptedAt { get; set; }

    [Column("weighed_at")]
    public DateTime? WeighedAt { get; set; }

    [Column("completed_at")]
    public DateTime? CompletedAt { get; set; }

    [ForeignKey(nameof(ShopId))]
    public Shop? Shop { get; set; }

    [ForeignKey(nameof(CustomerId))]
    public User? Customer { get; set; }

    [ForeignKey(nameof(ServiceId))]
    public Service? Service { get; set; }

    [ForeignKey(nameof(PromoId))]
    public Promotion? Promotion { get; set; }
}
