using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static class StaffOrderEndpoints
{
    private const int MaxPageSize = 100;
    private static readonly IReadOnlyDictionary<string, string> NextStatus = new Dictionary<string, string>
    {
        ["paid"] = "washing",
        ["washing"] = "drying",
        ["drying"] = "folding",
        ["folding"] = "ready_for_pickup",
    };

    public static IEndpointRouteBuilder MapStaffOrderEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var staff = endpoints.MapGroup("/api/staff")
            .WithTags("Staff Orders")
            .RequireAuthorization("Staff");

        staff.MapGet("/orders", GetQueueAsync);
        staff.MapGet("/orders/{orderCode}", GetOrderDetailsAsync);
        staff.MapPost("/orders/{orderCode}/accept", AcceptOrderAsync);
        staff.MapPost("/orders/{orderCode}/reject", RejectOrderAsync);
        staff.MapPost("/orders/{orderCode}/weight", RecordWeightAsync);
        staff.MapPost("/orders/{orderCode}/confirm-payment", ConfirmPaymentAsync);
        staff.MapPost("/orders/{orderCode}/advance", AdvanceOrderAsync);
        staff.MapPost("/pickup/verify", VerifyPickupAsync);
        staff.MapPost("/pickup/redeem", RedeemPickupAsync);
        staff.MapPatch("/services/{serviceId:int}", UpdateServicePriceAsync);
        staff.MapGet("/reports/summary", GetReportsSummaryAsync);
        return endpoints;
    }

    private static async Task<IResult> GetQueueAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken,
        string? status = null,
        string? search = null,
        int page = 1,
        int pageSize = 25)
    {
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);
        page = Math.Clamp(page, 1, int.MaxValue / pageSize);

        var query = db.Orders.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var normalized = NormalizeStatus(status);
            var statusExists = await db.OrderStatuses.AnyAsync(item => item.Code == normalized, cancellationToken);
            if (!statusExists)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["status"] = ["Choose a valid order status."] });
            query = query.Where(order => order.Status.Code == normalized);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(order => order.OrderCode.Contains(term)
                || order.CustomerNameSnapshot.Contains(term)
                || order.CustomerPhoneSnapshot.Contains(term));
        }

        var count = await query.CountAsync(cancellationToken);
        var orders = await query
            .OrderByDescending(order => order.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(order => new StaffOrderListItem(
                order.OrderCode,
                order.CustomerNameSnapshot,
                order.CustomerPhoneSnapshot,
                order.ServiceNameSnapshot,
                order.Status.Name,
                order.EstimatedWeightKg,
                order.ActualWeightKg,
                order.PricePerKgSnapshot,
                order.PricePerKgSnapshot * order.EstimatedWeightKg + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                order.ActualWeightKg == null
                    ? (decimal?)null
                    : order.PricePerKgSnapshot * order.ActualWeightKg.Value + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                order.Payments.Any(payment => payment.Status == "confirmed"),
                order.PreferredPaymentMethod,
                order.RequestedAt,
                order.CreatedAt,
                order.ReleasedAt))
            .ToListAsync(cancellationToken);

        return Results.Ok(new StaffOrderPage(orders, page, pageSize, count));
    }

    private static async Task<IResult> GetOrderDetailsAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var order = await db.Orders
            .Include(item => item.Status)
            .Include(item => item.AddOns).ThenInclude(item => item.AddOn)
            .Include(item => item.StatusHistory).ThenInclude(item => item.FromStatus)
            .Include(item => item.StatusHistory).ThenInclude(item => item.ToStatus)
            .Include(item => item.StatusHistory).ThenInclude(item => item.ChangedBy)
            .Include(item => item.Payments)
            .SingleOrDefaultAsync(item => item.OrderCode == orderCode, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });

        var actorId = GetActorId(principal);
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = "order.viewed",
            EntityType = "Order",
            EntityId = order.OrderCode,
            CreatedAt = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToDetail(order));
    }

    private static async Task<IResult> AcceptOrderAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var permissionError = await RequirePermissionAsync(principal, db, "approveOrders", cancellationToken);
        if (permissionError is not null) return permissionError;

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "pending_approval")
            return Results.Conflict(new { error = "Only pending bookings can be accepted." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await ChangeStatusAsync(db, order, "received", actorId, "Booking accepted.", now, cancellationToken);
        AddAudit(db, actorId, order, "order.accepted", new { order.Status.Code });
        AddCustomerNotification(db, order, actorId, "Booking Accepted", $"Your booking {order.OrderCode} was accepted.", now);
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, "Booking accepted."));
    }

    private static async Task<IResult> RejectOrderAsync(
        string orderCode,
        RejectOrderRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var permissionError = await RequirePermissionAsync(principal, db, "approveOrders", cancellationToken);
        if (permissionError is not null) return permissionError;

        var reason = request.Reason?.Trim();
        if (string.IsNullOrWhiteSpace(reason) || reason.Length < 8 || reason.Length > 500)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reason"] = ["Provide a rejection reason between 8 and 500 characters."] });

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "pending_approval")
            return Results.Conflict(new { error = "Only pending bookings can be rejected." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await ChangeStatusAsync(db, order, "rejected", actorId, reason, now, cancellationToken);
        AddAudit(db, actorId, order, "order.rejected", new { reason });
        AddCustomerNotification(db, order, actorId, "Booking Rejected", $"Booking {order.OrderCode} was rejected: {reason}", now);
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, "Booking rejected."));
    }

    private static async Task<IResult> RecordWeightAsync(
        string orderCode,
        RecordWeightRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (request.WeightKg <= 0 || request.WeightKg > 1000)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["weightKg"] = ["Enter a final weight greater than 0 and no more than 1000 kg."] });

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken, includeAddOns: true);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "received")
            return Results.Conflict(new { error = "Record final weight after accepting the booking and before payment." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        var finalTotal = FinalTotal(order, request.WeightKg);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        order.ActualWeightKg = decimal.Round(request.WeightKg, 3, MidpointRounding.AwayFromZero);
        await ChangeStatusAsync(db, order, "weighed", actorId, $"Final weight recorded: {order.ActualWeightKg:0.###} kg.", now, cancellationToken);
        AddAudit(db, actorId, order, "order.weight_recorded", new { weightKg = order.ActualWeightKg, finalTotal });
        AddCustomerNotification(db, order, actorId, "Laundry Weighed", $"Order {order.OrderCode} was weighed. Final total: ₱{finalTotal:0.00}.", now);
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, "Final weight recorded.", finalTotal));
    }

    private static async Task<IResult> ConfirmPaymentAsync(
        string orderCode,
        ConfirmPaymentRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var permissionError = await RequirePermissionAsync(principal, db, "confirmPayments", cancellationToken);
        if (permissionError is not null) return permissionError;

        var method = NormalizePaymentMethod(request.Method);
        if (method is null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["method"] = ["Choose Cash, GCash, or Maya."] });
        var reference = string.IsNullOrWhiteSpace(request.Reference) ? null : request.Reference.Trim();
        if (reference is { Length: > 120 })
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reference"] = ["Payment reference must be 120 characters or fewer."] });
        if (method != "Cash" && reference is null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reference"] = ["Enter the GCash or Maya payment reference."] });

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken, includeAddOns: true);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "weighed" || order.ActualWeightKg is null)
            return Results.Conflict(new { error = "Record the final weight before confirming payment." });
        if (await db.Payments.AnyAsync(payment => payment.OrderId == order.OrderId && payment.Status == "confirmed", cancellationToken))
            return Results.Conflict(new { error = "Payment for this order is already confirmed." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        var finalTotal = FinalTotal(order, order.ActualWeightKg.Value);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.Payments.Add(new Payment
        {
            OrderId = order.OrderId,
            ConfirmedByUserId = actorId,
            Amount = finalTotal,
            Method = method,
            Status = "confirmed",
            Reference = reference,
            ConfirmedAt = now,
            CreatedAt = now,
        });
        await ChangeStatusAsync(db, order, "paid", actorId, $"Payment confirmed: ₱{finalTotal:0.00} via {method}.", now, cancellationToken);
        AddAudit(db, actorId, order, "payment.confirmed", new { finalTotal, method, reference });
        AddCustomerNotification(db, order, actorId, "Payment Confirmed", $"Payment for order {order.OrderCode} was confirmed.", now);

        try
        {
            if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
                return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });
        }
        catch (DbUpdateException exception) when (exception.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            return Results.Conflict(new { error = "Payment for this order was confirmed by another request." });
        }

        return Results.Ok(ActionResponse(order, "Payment confirmed.", finalTotal));
    }

    private static async Task<IResult> UpdateServicePriceAsync(
        int serviceId,
        UpdateServicePriceRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var permissionError = await RequirePermissionAsync(principal, db, "editServicePrices", cancellationToken);
        if (permissionError is not null) return permissionError;
        if (request.PricePerKg <= 0 || request.PricePerKg > 10000)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["pricePerKg"] = ["Enter a price greater than 0 and no more than 10000."] });

        var service = await db.Services.SingleOrDefaultAsync(item => item.ServiceId == serviceId, cancellationToken);
        if (service is null) return Results.NotFound(new { error = "Service not found." });

        var actorId = GetActorId(principal);
        var oldPrice = service.PricePerKg;
        var now = DateTimeOffset.UtcNow;
        service.PricePerKg = decimal.Round(request.PricePerKg, 2, MidpointRounding.AwayFromZero);
        service.UpdatedAt = now;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = "service.price_updated",
            EntityType = "Service",
            EntityId = service.ServiceId.ToString(),
            BeforeJson = JsonSerializer.Serialize(new { pricePerKg = oldPrice }),
            AfterJson = JsonSerializer.Serialize(new { pricePerKg = service.PricePerKg }),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(new { serviceId, service.PricePerKg });
    }

    private static async Task<IResult> GetReportsSummaryAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var permissionError = await RequirePermissionAsync(principal, db, "viewReports", cancellationToken);
        if (permissionError is not null) return permissionError;

        var orderCount = await db.Orders.CountAsync(cancellationToken);
        var releasedCount = await db.Orders.CountAsync(order => order.Status.Code == "released", cancellationToken);
        var confirmedRevenue = await db.Payments
            .Where(payment => payment.Status == "confirmed")
            .SumAsync(payment => (decimal?)payment.Amount, cancellationToken) ?? 0;
        return Results.Ok(new { orderCount, releasedCount, confirmedRevenue });
    }

    private static async Task<IResult?> RequirePermissionAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        string permission,
        CancellationToken cancellationToken)
    {
        if (principal.IsInRole("owner")) return null;
        if (await ShopSettingsEndpoints.IsStaffPermissionEnabledAsync(db, permission, cancellationToken))
            return null;
        return Results.Problem(
            "Your account does not have permission to perform this action.",
            statusCode: StatusCodes.Status403Forbidden);
    }

    private static async Task<IResult> AdvanceOrderAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IDataProtectionProvider dataProtection,
        CancellationToken cancellationToken)
    {
        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken, includeAddOns: true);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (!NextStatus.TryGetValue(order.Status.Code, out var nextCode))
            return Results.Conflict(new { error = "This order cannot be advanced from its current status." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await ChangeStatusAsync(db, order, nextCode, actorId, $"Status advanced to {nextCode.Replace('_', ' ')}.", now, cancellationToken);

        var qrIssued = nextCode == "ready_for_pickup";
        if (qrIssued)
        {
            await db.PickupTokens
                .Where(token => token.OrderId == order.OrderId && token.UsedAt == null && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, now), cancellationToken);

            var rawToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
            db.PickupTokens.Add(new PickupToken
            {
                OrderId = order.OrderId,
                IssuedByUserId = actorId,
                TokenHash = HashToken(rawToken),
                ProtectedToken = dataProtection.CreateProtector("LaundryGo.PickupToken.v1").Protect(rawToken),
                ExpiresAt = now.AddDays(7),
                CreatedAt = now,
            });
        }

        AddAudit(db, actorId, order, "order.status_advanced", new { status = order.Status.Code, pickupQrIssued = qrIssued });
        AddCustomerNotification(db, order, actorId,
            qrIssued ? "Order Ready for Pickup" : "Order Updated",
            qrIssued
                ? $"Order {order.OrderCode} is ready. Your one-time pickup QR is available in your orders."
                : $"Order {order.OrderCode} moved to {order.Status.Name}.", now);
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, qrIssued ? "Order is ready; a one-time pickup QR was issued." : "Order status advanced.", PickupQrIssued: qrIssued));
    }

    private static async Task<IResult> RedeemPickupAsync(
        RedeemPickupRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token) || request.Token.Length > 256)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["token"] = ["Enter a valid pickup QR token."] });

        var tokenHash = HashToken(request.Token.Trim());
        var token = await db.PickupTokens.SingleOrDefaultAsync(item => item.TokenHash == tokenHash, cancellationToken);
        if (token is null) return Results.NotFound(new { error = "Pickup QR is invalid." });
        if (token.UsedAt is not null) return Results.Conflict(new { error = "This pickup QR has already been used." });
        if (token.RevokedAt is not null) return Results.Conflict(new { error = "This pickup QR is no longer valid." });
        var now = DateTimeOffset.UtcNow;
        if (token.ExpiresAt <= now) return Results.Json(new { error = "This pickup QR has expired." }, statusCode: StatusCodes.Status410Gone);

        var order = await db.Orders.Include(item => item.Status)
            .SingleOrDefaultAsync(item => item.OrderId == token.OrderId, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "ready_for_pickup")
            return Results.Conflict(new { error = "Order is not ready for pickup." });
        if (!await db.Payments.AnyAsync(payment => payment.OrderId == order.OrderId && payment.Status == "confirmed", cancellationToken))
            return Results.Conflict(new { error = "Payment must be confirmed before release." });

        var released = await db.OrderStatuses.SingleOrDefaultAsync(status => status.Code == "released", cancellationToken);
        if (released is null)
            return Results.Problem("Released order status is not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var actorId = GetActorId(principal);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var consumed = await db.PickupTokens
            .Where(item => item.PickupTokenId == token.PickupTokenId
                && item.UsedAt == null && item.RevokedAt == null && item.ExpiresAt > now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.UsedAt, now), cancellationToken);
        if (consumed != 1)
        {
            await transaction.RollbackAsync(cancellationToken);
            return Results.Conflict(new { error = "This pickup QR has already been used or is no longer valid." });
        }

        var previousStatus = order.Status;
        order.Status = released;
        order.OrderStatusId = released.OrderStatusId;
        order.ReleasedAt = now;
        order.UpdatedAt = now;
        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.OrderId,
            FromStatusId = previousStatus.OrderStatusId,
            ToStatusId = released.OrderStatusId,
            ChangedByUserId = actorId,
            Reason = "Pickup QR verified and redeemed.",
            ChangedAt = now,
        });
        AddAudit(db, actorId, order, "pickup.qr_redeemed", new { order.OrderCode, token.PickupTokenId });
        if (order.CustomerUserId is long customerId)
        {
            db.Notifications.Add(new Notification
            {
                UserId = customerId,
                OrderId = order.OrderId,
                TriggeredByUserId = actorId,
                Title = "Laundry Released",
                Message = $"Order {order.OrderCode} was released after pickup verification.",
                CreatedAt = now,
            });
        }

        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });
        return Results.Ok(new PickupRedeemResponse(order.OrderCode, released.Name, order.CustomerNameSnapshot, now));
    }

    private static async Task<IResult> VerifyPickupAsync(
        VerifyPickupRequest request,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token) || request.Token.Length > 256)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["token"] = ["Enter a valid pickup QR token."] });

        var tokenHash = HashToken(request.Token.Trim());
        var token = await db.PickupTokens.AsNoTracking()
            .SingleOrDefaultAsync(item => item.TokenHash == tokenHash, cancellationToken);
        if (token is null) return Results.NotFound(new { error = "Pickup QR is invalid." });
        if (token.UsedAt is not null) return Results.Conflict(new { error = "This pickup QR has already been used." });
        if (token.RevokedAt is not null) return Results.Conflict(new { error = "This pickup QR is no longer valid." });
        var now = DateTimeOffset.UtcNow;
        if (token.ExpiresAt <= now)
            return Results.Json(new { error = "This pickup QR has expired." }, statusCode: StatusCodes.Status410Gone);

        var order = await db.Orders.AsNoTracking()
            .Include(item => item.Status)
            .Include(item => item.AddOns)
            .SingleOrDefaultAsync(item => item.OrderId == token.OrderId, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "ready_for_pickup")
            return Results.Conflict(new { error = "Order is not ready for pickup." });
        var isPaid = await db.Payments.AnyAsync(
            payment => payment.OrderId == order.OrderId && payment.Status == "confirmed",
            cancellationToken);
        if (!isPaid) return Results.Conflict(new { error = "Payment must be confirmed before release." });

        var finalTotal = order.ActualWeightKg is { } weight
            ? FinalTotal(order, weight)
            : (decimal?)null;
        return Results.Ok(new PickupVerificationResponse(
            order.OrderCode,
            order.CustomerNameSnapshot,
            order.ServiceNameSnapshot,
            order.EstimatedWeightKg,
            order.ActualWeightKg,
            finalTotal,
            order.Status.Name,
            isPaid,
            token.ExpiresAt));
    }

    private static async Task<Order?> GetTrackedOrderAsync(
        LaundryGoDbContext db,
        string orderCode,
        CancellationToken cancellationToken,
        bool includeAddOns = false)
    {
        var query = db.Orders.Include(order => order.Status).AsQueryable();
        if (includeAddOns)
            query = query.Include(order => order.AddOns);
        return await query.SingleOrDefaultAsync(order => order.OrderCode == orderCode, cancellationToken);
    }

    private static async Task ChangeStatusAsync(
        LaundryGoDbContext db,
        Order order,
        string toCode,
        long actorId,
        string? reason,
        DateTimeOffset changedAt,
        CancellationToken cancellationToken)
    {
        var from = order.Status;
        var to = await db.OrderStatuses.SingleAsync(status => status.Code == toCode, cancellationToken);
        order.OrderStatusId = to.OrderStatusId;
        order.Status = to;
        order.UpdatedAt = changedAt;
        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.OrderId,
            FromStatusId = from.OrderStatusId,
            ToStatusId = to.OrderStatusId,
            ChangedByUserId = actorId,
            Reason = reason,
            ChangedAt = changedAt,
        });
    }

    private static void AddAudit(LaundryGoDbContext db, long actorId, Order order, string action, object after)
    {
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = action,
            EntityType = "Order",
            EntityId = order.OrderCode,
            AfterJson = JsonSerializer.Serialize(after),
            CreatedAt = DateTimeOffset.UtcNow,
        });
    }

    private static void AddCustomerNotification(
        LaundryGoDbContext db,
        Order order,
        long actorId,
        string title,
        string message,
        DateTimeOffset createdAt)
    {
        if (order.CustomerUserId is not long customerId) return;
        db.Notifications.Add(new Notification
        {
            UserId = customerId,
            OrderId = order.OrderId,
            TriggeredByUserId = actorId,
            Title = title,
            Message = message,
            CreatedAt = createdAt,
        });
    }

    private static StaffOrderDetail ToDetail(Order order)
    {
        var estimated = decimal.Round(
            order.PricePerKgSnapshot * order.EstimatedWeightKg + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
            2,
            MidpointRounding.AwayFromZero);
        decimal? final = order.ActualWeightKg is decimal weight ? FinalTotal(order, weight) : null;
        return new StaffOrderDetail(
            order.OrderCode,
            order.CustomerUserId,
            order.CustomerNameSnapshot,
            order.CustomerPhoneSnapshot,
            order.Source,
            order.ServiceNameSnapshot,
            order.PricePerKgSnapshot,
            order.EstimatedWeightKg,
            order.ActualWeightKg,
            estimated,
            final,
            order.BagsCount,
            order.PreferredPaymentMethod,
            order.Status.Name,
            order.RequestedAt,
            order.EstimatedReadyAt,
            order.ReleasedAt,
            order.Notes,
            order.AddOns.OrderBy(addOn => addOn.NameSnapshot).Select(addOn => addOn.NameSnapshot).ToArray(),
            order.StatusHistory.OrderBy(item => item.ChangedAt)
                .Select(item => new StaffStatusHistoryItem(item.FromStatus?.Name, item.ToStatus.Name, item.ChangedBy?.FullName, item.Reason, item.ChangedAt))
                .ToArray(),
            order.Payments.OrderBy(item => item.CreatedAt)
                .Select(item => new StaffPaymentItem(item.Amount, item.Method, item.Status, item.Reference, item.ConfirmedAt))
                .ToArray(),
            order.CreatedAt);
    }

    private static decimal FinalTotal(Order order, decimal weight) => decimal.Round(
        order.PricePerKgSnapshot * weight + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
        2,
        MidpointRounding.AwayFromZero);

    private static long GetActorId(ClaimsPrincipal principal) =>
        long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? id
            : throw new InvalidOperationException("Authenticated account ID is missing.");

    private static StaffOrderActionResponse ActionResponse(
        Order order,
        string message,
        decimal? finalTotal = null,
        bool PickupQrIssued = false) =>
        new(order.OrderCode, order.Status.Name, finalTotal, PickupQrIssued, message);

    private static string NormalizeStatus(string value) =>
        value.Trim().Replace(' ', '_').Replace('-', '_').ToLowerInvariant();

    private static string? NormalizePaymentMethod(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (value.Equals("cash", StringComparison.OrdinalIgnoreCase)) return "Cash";
        if (value.Equals("gcash", StringComparison.OrdinalIgnoreCase)) return "GCash";
        if (value.Equals("maya", StringComparison.OrdinalIgnoreCase)) return "Maya";
        return null;
    }

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static async Task<bool> SaveAndCommitAsync(
        LaundryGoDbContext db,
        Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction transaction,
        CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(cancellationToken);
            return false;
        }
    }
}
