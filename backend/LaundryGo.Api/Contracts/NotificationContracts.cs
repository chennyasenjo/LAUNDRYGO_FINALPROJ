namespace LaundryGo.Api.Contracts;

public sealed record NotificationResponse(
    long Id,
    string Title,
    string Message,
    string? OrderCode,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReadAt);

public sealed record NotificationListResponse(
    IReadOnlyList<NotificationResponse> Notifications,
    int UnreadCount);
