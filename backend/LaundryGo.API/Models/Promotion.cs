using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LaundryGo_api.Models;

[Table("PROMOTION")]
public class Promotion
{
    [Key]
    [Column("promo_id")]
    public int PromoId { get; set; }

    [Column("shop_id")]
    public int ShopId { get; set; }

    [Column("title")]
    public string? Title { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("discount_label")]
    public string? DiscountLabel { get; set; }

    [Column("discount_type")]
    public string? DiscountType { get; set; }

    [Column("discount_value")]
    public decimal DiscountValue { get; set; }

    [Column("start_date")]
    public DateOnly? StartDate { get; set; }

    [Column("end_date")]
    public DateOnly? EndDate { get; set; }

    [Column("cta_button_text")]
    public string? CtaButtonText { get; set; }

    [Column("banner_visual")]
    public string? BannerVisual { get; set; }

    [Column("banner_color")]
    public string? BannerColor { get; set; }

    [Column("terms_conditions")]
    public string? TermsConditions { get; set; }

    [Column("is_active")]
    public bool IsActive { get; set; }

    [Column("is_deleted")]
    public bool IsDeleted { get; set; }

    [ForeignKey(nameof(ShopId))]
    public Shop? Shop { get; set; }
}
