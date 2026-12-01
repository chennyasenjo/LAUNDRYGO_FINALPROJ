namespace LaundryGo.Api.Contracts;

public sealed record NotificationResponse(
    long Id,
    string Title,
    string Message,
    string? OrderCode,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReadAt,
    string? CustomerName = null,
    string? CustomerPhone = null,
    string? PreviousStatus = null,
    string? NewStatus = null,
    string? ActorName = null,
    string? Service = null,
    decimal? EstimatedWeightKg = null,
    decimal? ActualWeightKg = null,
    decimal? Total = null,
    string? PaymentStatus = null);

public sealed record NotificationListResponse(
    IReadOnlyList<NotificationResponse> Notifications,
    int UnreadCount);
