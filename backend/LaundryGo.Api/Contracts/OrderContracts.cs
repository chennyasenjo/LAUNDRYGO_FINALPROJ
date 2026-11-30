namespace LaundryGo.Api.Contracts;

public sealed record ServiceCatalogResponse(
    int Id,
    string Code,
    string Name,
    string? Description,
    decimal PricePerKg,
    int TurnaroundHours);

public sealed record AddOnCatalogResponse(
    int Id,
    string Code,
    string Name,
    decimal PricePerLoad);

public sealed record CreateOrderRequest(
    string? ServiceCode,
    decimal EstimatedWeightKg,
    DateTimeOffset? RequestedAt,
    int? BagsCount,
    IReadOnlyCollection<string>? AddOnCodes,
    string? PreferredPaymentMethod,
    string? Notes);

public sealed record OrderStatusEventResponse(
    string Status,
    DateTimeOffset ChangedAt,
    string? Reason);

public sealed record OrderResponse(
    string Id,
    string Service,
    int ServiceId,
    decimal PricePerKg,
    string Status,
    decimal EstimatedWeightKg,
    decimal? ActualWeightKg,
    decimal EstimatedTotal,
    decimal? FinalTotal,
    DateTimeOffset? RequestedAt,
    DateTimeOffset? EstimatedReadyAt,
    int? BagsCount,
    string PreferredPaymentMethod,
    string PaymentStatus,
    decimal? PaidAmount,
    DateTimeOffset? PaidAt,
    string? Notes,
    IReadOnlyList<OrderAddOnResponse> AddOns,
    string? PickupQrValue,
    IReadOnlyList<OrderStatusEventResponse> StatusHistory,
    DateTimeOffset CreatedAt);

public sealed record OrderAddOnResponse(string Name, decimal Price);

public sealed record PickupQrResponse(
    string OrderCode,
    string Token,
    DateTimeOffset ExpiresAt);
