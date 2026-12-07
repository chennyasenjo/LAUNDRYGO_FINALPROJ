namespace LaundryGo.Api.Contracts;

public sealed record ServiceCatalogResponse(
    int Id,
    string Code,
    string Name,
    string? Description,
    decimal PricePerKg,
    int TurnaroundHours,
    string? PhotoUrl = null,
    decimal MinimumWeightKg = 0.5m);

public sealed record AddOnCatalogResponse(
    int Id,
    string Code,
    string Name,
    decimal PricePerLoad,
    string? Description = null,
    bool IsActive = true,
    string Unit = "load");

public sealed record CreateOrderRequest(
    string? ServiceCode,
    decimal EstimatedWeightKg,
    DateTimeOffset? RequestedAt,
    int? BagsCount,
    IReadOnlyCollection<string>? AddOnCodes,
    string? PreferredPaymentMethod,
    string? Notes,
    string? PromotionCode = null);

public sealed record OrderStatusEventResponse(
    string Status,
    DateTimeOffset ChangedAt,
    string? Reason,
    string? ChangedBy = null);

public sealed record OrderAddOnResponse(
    string Name,
    decimal Price);

public sealed record OrderResponse(
    string Id,
    string Service,
    string Status,
    decimal EstimatedWeightKg,
    decimal EstimatedTotal,
    DateTimeOffset? RequestedAt,
    int? BagsCount,
    string PreferredPaymentMethod,
    string? Notes,
    IReadOnlyList<OrderAddOnResponse> AddOns,
    string? PickupQrValue,
    IReadOnlyList<OrderStatusEventResponse> StatusHistory,
    DateTimeOffset CreatedAt,
    int ServiceId,
    decimal PricePerKg,
    decimal? ActualWeightKg,
    decimal? FinalTotal,
    DateTimeOffset? EstimatedReadyAt,
    string PaymentStatus,
    decimal PaidAmount,
    DateTimeOffset? PaidAt,
    string PaymentMethod,
    DateTimeOffset UpdatedAt,
    IReadOnlyList<OrderAddOnResponse> AddOnDetails,
    string Source = "online",
    DateTimeOffset? ReleasedAt = null,
    string? PaymentReference = null,
    decimal? PaymentAmount = null,
    DateTimeOffset? PaymentSubmittedAt = null,
    string? PaymentSenderPhone = null,
    string? PaymentNote = null,
    string? PromotionTitle = null,
    decimal? PromotionDiscountPercent = null,
    decimal PromotionDiscountAmount = 0);

public sealed record SubmitGcashReferenceRequest(
    string? ReferenceNumber,
    string? SenderPhone,
    string? Note);

public sealed record PickupQrResponse(
    string OrderCode,
    string Token,
    DateTimeOffset ExpiresAt);
