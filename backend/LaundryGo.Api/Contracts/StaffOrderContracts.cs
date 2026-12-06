namespace LaundryGo.Api.Contracts;

public sealed record StaffOrderListItem(
    string OrderCode,
    long? CustomerUserId,
    string CustomerName,
    string CustomerPhone,
    string Source,
    string Service,
    string Status,
    decimal EstimatedWeightKg,
    decimal? ActualWeightKg,
    decimal EstimatedTotal,
    decimal? FinalTotal,
    DateTimeOffset? RequestedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    bool IsPaid,
    string PreferredPaymentMethod,
    string? PaymentMethod,
    string PaymentStatus,
    decimal? PaymentAmount,
    string? PaymentReference,
    string? PaymentSenderPhone,
    string? PaymentNote,
    DateTimeOffset? PaymentCreatedAt,
    DateTimeOffset? PaymentConfirmedAt,
    DateTimeOffset? ReleasedAt);

public sealed record StaffOrderPage(
    IReadOnlyList<StaffOrderListItem> Orders,
    int Page,
    int PageSize,
    int TotalCount);

public sealed record StaffOrderDetail(
    string OrderCode,
    long? CustomerUserId,
    string CustomerName,
    string CustomerPhone,
    string Source,
    string Service,
    decimal PricePerKg,
    decimal EstimatedWeightKg,
    decimal? ActualWeightKg,
    decimal EstimatedTotal,
    decimal? FinalTotal,
    int? BagsCount,
    string PreferredPaymentMethod,
    string Status,
    DateTimeOffset? RequestedAt,
    DateTimeOffset? EstimatedReadyAt,
    DateTimeOffset? ReleasedAt,
    string? Notes,
    IReadOnlyList<string> AddOns,
    IReadOnlyList<StaffStatusHistoryItem> StatusHistory,
    IReadOnlyList<StaffPaymentItem> Payments,
    DateTimeOffset CreatedAt);

public sealed record StaffStatusHistoryItem(
    string? FromStatus,
    string ToStatus,
    string? ChangedBy,
    string? Reason,
    DateTimeOffset ChangedAt);

public sealed record StaffPaymentItem(
    decimal Amount,
    string Method,
    string Status,
    string? Reference,
    DateTimeOffset? ConfirmedAt,
    DateTimeOffset CreatedAt,
    string? SenderPhone,
    string? SubmissionNote);

public sealed record RejectOrderRequest(string? Reason);
public sealed record RecordWeightRequest(decimal WeightKg);
public sealed record ConfirmPaymentRequest(string? Method, string? Reference);
public sealed record RedeemPickupRequest(string? Token);
public sealed record CreateWalkInOrderRequest(
    string? CustomerName,
    string? CustomerPhone,
    string? ServiceCode,
    decimal EstimatedWeightKg,
    string? PreferredPaymentMethod,
    string? Notes);

public sealed record StaffOrderActionResponse(
    string OrderCode,
    string Status,
    decimal? FinalTotal,
    bool PickupQrIssued,
    string Message);

public sealed record PickupRedeemResponse(
    string OrderCode,
    string Status,
    string CustomerName,
    DateTimeOffset ReleasedAt);
