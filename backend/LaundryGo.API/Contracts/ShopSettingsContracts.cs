namespace LaundryGo.Api.Contracts;

public sealed record ShopSettingsDocument
{
    public string? BusinessName { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }
    public string? Address { get; init; }
    public string? Location { get; init; }
    public string? LogoUrl { get; init; }
    public string? CoverUrl { get; init; }
    public string? GcashNumber { get; init; }
    public string? GcashAccountName { get; init; }
    public string? GcashQrImageUrl { get; init; }
    public string? ShopNotice { get; init; }
    public bool AcceptingBookings { get; init; } = true;
    public bool NotifyNewOrder { get; init; } = true;
    public bool NotifyPayment { get; init; } = true;
    public bool NotifyReady { get; init; } = true;
    public IReadOnlyList<ShopDaySchedule> Schedule { get; init; } = [];
    public IReadOnlyList<ShopClosure> Closures { get; init; } = [];
    public LoyaltySettings Loyalty { get; init; } = new();
    public PromotionSettings Promotion { get; init; } = new();
    public BookingRulesSettings BookingRules { get; init; } = new();
    public StaffPermissionSettings StaffPermissions { get; init; } = new();
}

public sealed record ShopDaySchedule(
    string Day,
    bool IsClosed,
    string? OpensAt,
    string? ClosesAt);

public sealed record ShopClosure(DateOnly Date, string? Label);

public sealed record LoyaltySettings(
    bool Enabled = false,
    int? OrdersNeeded = null,
    string? Reward = null);

public sealed record PromotionSettings(
    bool Enabled = false,
    string? Title = null,
    string? Description = null,
    decimal? DiscountPercent = null,
    DateOnly? StartsOn = null,
    DateOnly? EndsOn = null);

public sealed record PromotionOfferResponse(
    string Code,
    string Title,
    string Description,
    decimal DiscountPercent,
    DateOnly StartsOn,
    DateOnly EndsOn,
    string? ServiceCode = null,
    int? MinimumBags = null);

public static class SeasonalPromotionCatalog
{
    private static readonly PromotionOfferResponse[] Offers =
    [
        new("christmas-sale-2026", "Christmas Sale",
            "10% off your laundry when you bring 3 or more bags/items.", 10m,
            new DateOnly(2026, 12, 1), new DateOnly(2026, 12, 31), MinimumBags: 3),
        new("heavy-laundry-2026", "Heavy Laundry",
            "Get 10% off Heavy Laundry service only.", 10m,
            new DateOnly(2026, 12, 5), new DateOnly(2026, 12, 15), ServiceCode: "heavy-laundry"),
    ];

    public static IReadOnlyList<PromotionOfferResponse> GetVisible(DateOnly today) =>
        Offers.Where(offer => offer.EndsOn >= today).ToArray();

    public static PromotionOfferResponse? Find(string? code) =>
        Offers.SingleOrDefault(offer => string.Equals(offer.Code, code, StringComparison.OrdinalIgnoreCase));
}

public sealed record BookingRulesSettings(
    int? OrdersPerDay = null,
    decimal? MaximumWeightKg = null,
    decimal? MinimumOrderKg = null,
    string? SameDayCutoff = null,
    bool AutoApproveReturningCustomers = false);

public sealed record StaffPermissionSettings(
    bool ApproveOrders = true,
    bool ConfirmPayments = true,
    bool EditServicePrices = true,
    bool ViewReports = true);

public sealed record AdminShopSettingsResponse(
    ShopSettingsDocument Settings,
    string? LastUpdatedBy,
    DateTimeOffset? LastUpdatedAt);

public sealed record PublicShopSettingsResponse(
    string? BusinessName,
    string? Phone,
    string? Email,
    string? Address,
    string? Location,
    string? LogoUrl,
    string? CoverUrl,
    string? GcashNumber,
    string? GcashAccountName,
    string? GcashQrImageUrl,
    string? ShopNotice,
    bool AcceptingBookings,
    IReadOnlyList<ShopDaySchedule> Schedule,
    IReadOnlyList<ShopClosure> Closures,
    LoyaltySettings Loyalty,
    BookingRulesSettings BookingRules,
    PromotionSettings? ActivePromotion,
    IReadOnlyList<PromotionOfferResponse>? Promotions = null);
