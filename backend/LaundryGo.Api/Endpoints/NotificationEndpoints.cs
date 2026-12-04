using System.Security.Claims;
using System.Text.Json;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static class NotificationEndpoints
{
    public static IEndpointRouteBuilder MapNotificationEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var notifications = endpoints.MapGroup("/api/notifications")
            .WithTags("Notifications")
            .RequireAuthorization();

        notifications.MapGet("/mine", GetMineAsync);
        notifications.MapPatch("/{notificationId:long}/read", MarkReadAsync);
        notifications.MapPost("/read-all", MarkAllReadAsync);
        return endpoints;
    }

    private static async Task<IResult> GetMineAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(principal, out var userId)) return Results.Unauthorized();

        var unreadCount = await db.Notifications.AsNoTracking()
            .CountAsync(notification => notification.UserId == userId && notification.ReadAt == null, cancellationToken);

        var recentNotificationIds = db.Notifications.AsNoTracking()
            .Where(notification => notification.UserId == userId)
            .OrderByDescending(notification => notification.CreatedAt)
            .ThenByDescending(notification => notification.NotificationId)
            .Select(notification => notification.NotificationId)
            .Take(100);

        var notifications = await db.Notifications.AsNoTracking()
            .AsSplitQuery()
            .Where(notification => notification.UserId == userId
                && (notification.ReadAt == null || recentNotificationIds.Contains(notification.NotificationId)))
            .OrderByDescending(notification => notification.CreatedAt)
            .ThenByDescending(notification => notification.NotificationId)
            .Include(notification => notification.TriggeredBy)
            .Include(notification => notification.Order)
                .ThenInclude(order => order!.StatusHistory)
                    .ThenInclude(history => history.FromStatus)
            .Include(notification => notification.Order)
                .ThenInclude(order => order!.StatusHistory)
                    .ThenInclude(history => history.ToStatus)
            .Include(notification => notification.Order)
                .ThenInclude(order => order!.Payments)
            .Include(notification => notification.Order)
                .ThenInclude(order => order!.AddOns)
            .ToListAsync(cancellationToken);

        var items = notifications.Select(notification =>
        {
            var order = notification.Order;
            var transition = order?.StatusHistory
                .Where(history => history.ChangedAt == notification.CreatedAt)
                .OrderByDescending(history => history.OrderStatusHistoryId)
                .FirstOrDefault();
            var paid = order?.Payments
                .Where(payment => payment.Status == "confirmed")
                .OrderByDescending(payment => payment.ConfirmedAt)
                .FirstOrDefault();
            var weight = order?.ActualWeightKg;
            decimal? total = order is null
                ? null
                : weight is decimal actualWeight
                    ? decimal.Round(
                        order.PricePerKgSnapshot * actualWeight * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
                            + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                        2,
                        MidpointRounding.AwayFromZero)
                    : order.EstimatedTotal;

            return new NotificationResponse(
                notification.NotificationId,
                notification.Title,
                notification.Message,
                order?.OrderCode,
                notification.CreatedAt,
                notification.ReadAt,
                order?.CustomerNameSnapshot,
                order?.CustomerPhoneSnapshot,
                transition?.FromStatus?.Name,
                transition?.ToStatus.Name,
                notification.TriggeredBy?.FullName,
                order?.ServiceNameSnapshot,
                order?.EstimatedWeightKg,
                weight,
                total,
                paid is null ? "unpaid" : "paid");
        }).ToArray();

        return Results.Ok(new NotificationListResponse(items, unreadCount));
    }

    private static async Task<IResult> MarkReadAsync(
        long notificationId,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(principal, out var userId)) return Results.Unauthorized();

        var now = DateTimeOffset.UtcNow;
        var changed = await db.Notifications
            .Where(notification => notification.NotificationId == notificationId
                && notification.UserId == userId
                && notification.ReadAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(notification => notification.ReadAt, now), cancellationToken);

        if (changed == 0)
        {
            var ownedNotification = await db.Notifications.AsNoTracking()
                .Where(notification => notification.NotificationId == notificationId && notification.UserId == userId)
                .Select(notification => new { notification.NotificationId, notification.ReadAt })
                .SingleOrDefaultAsync(cancellationToken);
            if (ownedNotification is null) return Results.NotFound(new { error = "Notification not found." });
            return Results.Ok(new { id = ownedNotification.NotificationId, readAt = ownedNotification.ReadAt });
        }

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = userId,
            ActionCode = "notification.read",
            EntityType = "Notification",
            EntityId = notificationId.ToString(),
            AfterJson = JsonSerializer.Serialize(new { readAt = now }),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(new { id = notificationId, readAt = now });
    }

    private static async Task<IResult> MarkAllReadAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(principal, out var userId)) return Results.Unauthorized();

        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var changed = await db.Notifications
            .Where(notification => notification.UserId == userId && notification.ReadAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(notification => notification.ReadAt, now), cancellationToken);

        if (changed > 0)
        {
            db.AuditLogs.Add(new AuditLog
            {
                ActorUserId = userId,
                ActionCode = "notification.read_all",
                EntityType = "Notification",
                AfterJson = JsonSerializer.Serialize(new { count = changed, readAt = now }),
                CreatedAt = now,
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return Results.Ok(new { updatedCount = changed, readAt = now });
    }

    private static bool TryGetUserId(ClaimsPrincipal principal, out long userId) =>
        long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
