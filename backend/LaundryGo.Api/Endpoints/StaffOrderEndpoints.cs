using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using LaundryGo.Api.Services;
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

        staff.MapGet("/customers", GetCustomersAsync);
        staff.MapGet("/orders", GetQueueAsync);
        staff.MapPost("/orders/walk-in", CreateWalkInOrderAsync);
        staff.MapGet("/orders/{orderCode}", GetOrderDetailsAsync);
        staff.MapPost("/orders/{orderCode}/accept", AcceptOrderAsync);
        staff.MapPost("/orders/{orderCode}/reject", RejectOrderAsync);
        staff.MapPost("/orders/{orderCode}/weight", RecordWeightAsync);
        staff.MapPost("/orders/{orderCode}/confirm-payment", ConfirmPaymentAsync);
        staff.MapPost("/orders/{orderCode}/advance", AdvanceOrderAsync);
        staff.MapPost("/orders/{orderCode}/release", ManualReleaseOrderAsync);
        staff.MapPost("/pickup/verify", VerifyPickupAsync);
        staff.MapPost("/pickup/redeem", RedeemPickupAsync);
        return endpoints;
    }

    private static async Task<IResult> GetCustomersAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var customers = await db.Users.AsNoTracking()
            .Where(user => user.RoleId == RoleIds.Customer)
            .OrderBy(user => user.FullName)
            .Select(user => new
            {
                id = user.UserId,
                name = user.FullName,
                email = user.Email,
                phone = user.Phone,
            })
            .ToListAsync(cancellationToken);

        return Results.Ok(new { customers });
    }

    private static async Task<IResult> CreateWalkInOrderAsync(
        CreateWalkInOrderRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var shopSettings = await ShopSettingsEndpoints.ReadSettingsAsync(db, cancellationToken);
        var defaultBookingRules = ShopSettingsDefaults.Create().BookingRules;
        var minimumWeightKg = shopSettings.BookingRules.MinimumOrderKg
            ?? defaultBookingRules.MinimumOrderKg
            ?? 0.5m;
        var maximumWeightKg = shopSettings.BookingRules.MaximumWeightKg
            ?? defaultBookingRules.MaximumWeightKg
            ?? 50m;
        var name = request.CustomerName?.Trim();
        var phone = NormalizeWalkInPhone(request.CustomerPhone);
        var serviceCode = request.ServiceCode?.Trim().ToLowerInvariant();
        var method = string.Equals(request.PreferredPaymentMethod, "Pay at pickup", StringComparison.OrdinalIgnoreCase)
            ? "Cash"
            : request.PreferredPaymentMethod?.Trim();
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(name) || name.Length > 120)
            errors["customerName"] = ["Enter a customer name up to 120 characters."];
        if (phone is { Length: > 32 } || (phone is not null && !System.Text.RegularExpressions.Regex.IsMatch(phone, @"^[+]?\d{7,16}$")))
            errors["customerPhone"] = ["Enter a valid phone number."];
        if (string.IsNullOrWhiteSpace(serviceCode)) errors["serviceCode"] = ["Choose a service."];
        if (request.EstimatedWeightKg < minimumWeightKg || request.EstimatedWeightKg > maximumWeightKg)
            errors["estimatedWeightKg"] = [$"Weight must be between {minimumWeightKg} and {maximumWeightKg} kg."];
        if (method is not ("Cash" or "GCash"))
            errors["preferredPaymentMethod"] = ["Choose Cash or GCash."];
        if (request.Notes?.Length > 2000) errors["notes"] = ["Notes must be 2000 characters or fewer."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId))
            return Results.Unauthorized();

        var service = await db.Services.AsNoTracking().SingleOrDefaultAsync(item => item.Code == serviceCode && item.IsActive, cancellationToken);
        if (service is null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["serviceCode"] = ["Choose an available laundry service."] });
        var serviceMinimumWeightKg = Math.Max(minimumWeightKg, service.MinimumWeightKg);
        if (request.EstimatedWeightKg < serviceMinimumWeightKg)
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["estimatedWeightKg"] = [$"Weight must be between {serviceMinimumWeightKg} and {maximumWeightKg} kg for this service."],
            });
        var received = await db.OrderStatuses.SingleOrDefaultAsync(item => item.Code == "received", cancellationToken);
        if (received is null) return Results.Problem("Order statuses are not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var now = DateTimeOffset.UtcNow;
        var estimatedTotal = decimal.Round(
            service.PricePerKg * request.EstimatedWeightKg,
            2,
            MidpointRounding.AwayFromZero);
        var order = new Order
        {
            OrderCode = $"LG-{now:yyyyMMdd}-{Guid.NewGuid():N}"[..28].ToUpperInvariant(),
            CustomerUserId = null,
            CreatedByUserId = actorId,
            OrderStatusId = received.OrderStatusId,
            ServiceId = service.ServiceId,
            CustomerNameSnapshot = name!,
            CustomerPhoneSnapshot = phone ?? string.Empty,
            ServiceNameSnapshot = service.Name,
            PricePerKgSnapshot = service.PricePerKg,
            EstimatedWeightKg = request.EstimatedWeightKg,
            EstimatedTotal = estimatedTotal,
            PreferredPaymentMethod = method!,
            Source = "walk_in",
            RequestedAt = now,
            EstimatedReadyAt = now.AddHours(service.TurnaroundHours),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        var staffIds = await db.Users.AsNoTracking()
            .Where(user => user.IsActive
                && user.UserId != actorId
                && (user.RoleId == RoleIds.Staff || user.RoleId == RoleIds.Owner))
            .Select(user => user.UserId).ToListAsync(cancellationToken);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.Orders.Add(order);
        await db.SaveChangesAsync(cancellationToken);
        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.OrderId, FromStatusId = null, ToStatusId = received.OrderStatusId,
            ChangedByUserId = actorId, Reason = "Walk-in booking recorded by staff.", ChangedAt = now,
        });
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId, ActionCode = "order.walk_in_created", EntityType = "Order",
            EntityId = order.OrderCode,
            AfterJson = JsonSerializer.Serialize(new { order.OrderCode, order.CustomerNameSnapshot, service.Code, order.EstimatedWeightKg }),
            CreatedAt = now,
        });
        foreach (var userId in staffIds)
            db.Notifications.Add(new Notification
            {
                UserId = userId, OrderId = order.OrderId, TriggeredByUserId = actorId,
                Title = "Walk-in Order Recorded", Message = $"Walk-in order {order.OrderCode} was recorded.", CreatedAt = now,
            });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Results.Created($"/api/staff/orders/{order.OrderCode}", new
        {
            order.OrderCode,
            customerName = order.CustomerNameSnapshot,
            service = service.Name,
            status = received.Name,
            estimatedTotal = order.EstimatedTotal,
            createdAt = now,
        });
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
                order.CustomerUserId,
                order.CustomerNameSnapshot,
                order.CustomerPhoneSnapshot,
                order.Source,
                order.ServiceNameSnapshot,
                order.Status.Name,
                order.EstimatedWeightKg,
                order.ActualWeightKg,
                order.EstimatedTotal,
                order.ActualWeightKg.HasValue
                    ? decimal.Round(
                        order.PricePerKgSnapshot * order.ActualWeightKg.Value
                            * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
                            + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                        2,
                        MidpointRounding.AwayFromZero)
                    : (decimal?)null,
                order.RequestedAt,
                order.CreatedAt,
                order.UpdatedAt,
                order.Payments.Any(payment => payment.Status == "confirmed"),
                order.PreferredPaymentMethod,
                order.Payments.Where(payment => payment.Status == "confirmed")
                    .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
                    .Select(payment => payment.Method).FirstOrDefault()
                    ?? order.Payments.Where(payment => payment.Status == "pending")
                        .OrderByDescending(payment => payment.CreatedAt)
                        .Select(payment => payment.Method).FirstOrDefault(),
                order.Payments.Any(payment => payment.Status == "confirmed") ? "confirmed"
                    : order.Payments.Any(payment => payment.Status == "pending") ? "pending" : "unpaid",
                order.Payments.Where(payment => payment.Status == "confirmed")
                    .Select(payment => (decimal?)payment.Amount).Sum()
                    ?? order.Payments.Where(payment => payment.Status == "pending")
                        .OrderByDescending(payment => payment.CreatedAt)
                        .Select(payment => (decimal?)payment.Amount).FirstOrDefault(),
                order.Payments.Where(payment => payment.Status == "confirmed")
                    .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
                    .Select(payment => payment.Reference).FirstOrDefault()
                    ?? order.Payments.Where(payment => payment.Status == "pending")
                        .OrderByDescending(payment => payment.CreatedAt)
                        .Select(payment => payment.Reference).FirstOrDefault(),
                order.Payments.Where(payment => payment.Status == "pending")
                    .OrderByDescending(payment => payment.CreatedAt)
                    .Select(payment => payment.SenderPhone).FirstOrDefault(),
                order.Payments.Where(payment => payment.Status == "pending")
                    .OrderByDescending(payment => payment.CreatedAt)
                    .Select(payment => payment.SubmissionNote).FirstOrDefault(),
                order.Payments.Where(payment => payment.Status == "confirmed")
                    .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
                    .Select(payment => (DateTimeOffset?)payment.CreatedAt).FirstOrDefault()
                    ?? order.Payments.Where(payment => payment.Status == "pending")
                        .OrderByDescending(payment => payment.CreatedAt)
                        .Select(payment => (DateTimeOffset?)payment.CreatedAt).FirstOrDefault(),
                order.Payments.Where(payment => payment.Status == "confirmed")
                    .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
                    .Select(payment => payment.ConfirmedAt).FirstOrDefault(),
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
        if (!principal.IsInRole("owner")
            && !await ShopSettingsEndpoints.IsStaffPermissionEnabledAsync(db, "approveOrders", cancellationToken))
            return Results.Forbid();

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "pending_approval")
            return Results.Conflict(new { error = "Only pending bookings can be accepted." });

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await ChangeStatusAsync(db, order, "received", actorId, "Booking accepted.", now, cancellationToken);
        AddAudit(db, actorId, order, "order.accepted", new { order.Status.Code });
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
        if (!principal.IsInRole("owner")
            && !await ShopSettingsEndpoints.IsStaffPermissionEnabledAsync(db, "approveOrders", cancellationToken))
            return Results.Forbid();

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
        var shopSettings = await ShopSettingsEndpoints.ReadSettingsAsync(db, cancellationToken);
        var defaultMaximumWeightKg = ShopSettingsDefaults.Create().BookingRules.MaximumWeightKg ?? 50m;
        var maximumWeightKg = shopSettings.BookingRules.MaximumWeightKg ?? defaultMaximumWeightKg;
        if (request.WeightKg < 0.5m || request.WeightKg > maximumWeightKg)
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["weightKg"] = [$"Final weight must be between 0.5 and {maximumWeightKg} kg."],
            });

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
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, "Final weight recorded.", finalTotal));
    }

    private static async Task<IResult> ConfirmPaymentAsync(
        string orderCode,
        ConfirmPaymentRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IEmailReceiptService emailReceiptService,
        ICustomerAlertService customerAlertService,
        CancellationToken cancellationToken)
    {
        if (!principal.IsInRole("owner")
            && !await ShopSettingsEndpoints.IsStaffPermissionEnabledAsync(db, "confirmPayments", cancellationToken))
            return Results.Forbid();

        return await ConfirmPaymentCoreAsync(
            orderCode,
            request,
            principal,
            db,
            emailReceiptService,
            customerAlertService,
            cancellationToken,
            isSandbox: false);
    }

    internal static Task<IResult> CompleteSandboxGcashPaymentAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IHostEnvironment environment,
        IEmailReceiptService emailReceiptService,
        ICustomerAlertService customerAlertService,
        CancellationToken cancellationToken)
    {
        if (!environment.IsDevelopment())
            return Task.FromResult<IResult>(Results.NotFound());

        var reference = $"DEMO-{Convert.ToHexString(RandomNumberGenerator.GetBytes(6))}";
        return ConfirmPaymentCoreAsync(
            orderCode,
            new ConfirmPaymentRequest("GCash", reference),
            principal,
            db,
            emailReceiptService,
            customerAlertService,
            cancellationToken,
            isSandbox: true);
    }

    private static async Task<IResult> ConfirmPaymentCoreAsync(
        string orderCode,
        ConfirmPaymentRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IEmailReceiptService emailReceiptService,
        ICustomerAlertService customerAlertService,
        CancellationToken cancellationToken,
        bool isSandbox)
    {
        var method = NormalizePaymentMethod(request.Method);
        if (method is null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["method"] = ["Choose Cash or GCash."] });
        var reference = string.IsNullOrWhiteSpace(request.Reference) ? null : request.Reference.Trim();
        if (method == "GCash" && reference is not null)
            reference = reference.ToUpperInvariant();
        if (reference is { Length: > 120 })
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reference"] = ["Payment reference must be 120 characters or fewer."] });
        if (method != "Cash" && reference is null)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reference"] = ["Enter the GCash payment reference."] });
        if (method == "GCash" && reference is not null
            && !System.Text.RegularExpressions.Regex.IsMatch(reference, @"^[A-Za-z0-9-]{6,32}$"))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reference"] = ["Use 6 to 32 letters, numbers, or dashes for the GCash reference."] });

        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken, includeAddOns: true, includePayments: true);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        var actorId = GetActorId(principal);
        if (isSandbox && order.CustomerUserId != actorId)
            return Results.NotFound(new { error = "Order not found." });
        if (isSandbox && order.PreferredPaymentMethod != "GCash")
            return Results.Conflict(new { error = "This order is not set to pay by GCash." });
        if (order.Status.Code != "weighed" || order.ActualWeightKg is null)
            return Results.Conflict(new { error = "Record the final weight before confirming payment." });
        if (order.Payments.Any(payment => payment.Status == "confirmed"))
            return Results.Conflict(new { error = "Payment for this order is already confirmed." });

        await using var transaction = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable,
            cancellationToken);
        if (method == "GCash" && reference is not null
            && await db.Payments.AsNoTracking().AnyAsync(payment =>
                payment.OrderId != order.OrderId
                && payment.Method == "GCash"
                && payment.Status == "confirmed"
                && payment.Reference != null
                && payment.Reference.ToUpper() == reference,
                cancellationToken))
            return Results.Conflict(new { error = "This GCash reference has already been confirmed for another order." });

        var now = DateTimeOffset.UtcNow;
        var finalTotal = FinalTotal(order, order.ActualWeightKg.Value);
        var payment = order.Payments
            .Where(item => item.Method == "GCash" && item.Status == "pending")
            .OrderByDescending(item => item.CreatedAt)
            .FirstOrDefault();
        if (isSandbox && payment is not null
            && !(payment.SubmissionNote?.StartsWith("SANDBOX DEMO", StringComparison.OrdinalIgnoreCase) ?? false))
            return Results.Conflict(new { error = "A GCash reference is already awaiting staff verification." });
        if (!isSandbox && method == "GCash" && payment is not null
            && !string.Equals(payment.Reference, reference, StringComparison.OrdinalIgnoreCase))
            return Results.Conflict(new { error = "The submitted GCash reference does not match the customer's pending reference." });

        if (method == "Cash")
        {
            foreach (var pending in order.Payments.Where(item => item.Status == "pending"))
                pending.Status = "voided";
            payment = null;
        }
        if (payment is null)
        {
            payment = new Payment
            {
                OrderId = order.OrderId,
                ConfirmedByUserId = isSandbox ? null : actorId,
                Amount = finalTotal,
                Method = method,
                Status = "confirmed",
                Reference = reference,
                SubmissionNote = isSandbox ? "SANDBOX DEMO — no real funds were transferred." : null,
                ConfirmedAt = now,
                CreatedAt = now,
            };
            db.Payments.Add(payment);
        }
        else
        {
            payment.ConfirmedByUserId = isSandbox ? null : actorId;
            payment.Amount = finalTotal;
            payment.Status = "confirmed";
            payment.Reference = reference;
            if (isSandbox)
                payment.SubmissionNote = "SANDBOX DEMO — no real funds were transferred.";
            payment.ConfirmedAt = now;
        }

        await ChangeStatusAsync(
            db,
            order,
            "paid",
            actorId,
            $"Payment confirmed: ₱{finalTotal:0.00} via {method}.",
            now,
            cancellationToken,
            payment);
        await ChangeStatusAsync(
            db,
            order,
            "washing",
            actorId,
            isSandbox
                ? "Sandbox GCash payment completed; order automatically advanced to washing."
                : "Payment confirmed; order automatically advanced to washing.",
            now.AddTicks(1),
            cancellationToken);
        AddAudit(db, actorId, order, "payment.confirmed", new { finalTotal, method, reference, isSandbox });
        AddAudit(db, actorId, order, "order.status_advanced", new { status = "washing", isSandbox });

        try
        {
            if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
                return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });
        }
        catch (DbUpdateException exception) when (exception.GetBaseException() is SqlException { Number: 2601 or 2627 } sqlException)
        {
            if (method == "GCash"
                && sqlException.Message.Contains("IX_Payments_ConfirmedGcashReference", StringComparison.OrdinalIgnoreCase))
                return Results.Conflict(new { error = "This GCash reference has already been confirmed for another order." });
            return Results.Conflict(new { error = "Payment for this order was confirmed by another request." });
        }

        var receiptDelivered = true;
        if (method == "GCash")
            receiptDelivered = await emailReceiptService.SendGcashReceiptAsync(order, payment, cancellationToken);

        if (method == "GCash" && !isSandbox)
        {
            var customerEmail = order.CustomerUserId is long customerId
                ? await db.Users.AsNoTracking()
                    .Where(user => user.UserId == customerId)
                    .Select(user => user.Email)
                    .SingleOrDefaultAsync(cancellationToken)
                : null;
            await customerAlertService.SendCustomerAlertAsync(
                new CustomerAlertRequest(
                    ["sms", "email"],
                    order.CustomerPhoneSnapshot,
                    customerEmail,
                    new CustomerAlertOrder(order.OrderCode, order.CustomerNameSnapshot),
                    new CustomerAlertPayment(payment.Method, payment.Amount, payment.Reference)),
                cancellationToken);
        }

        var message = isSandbox
            ? "Sandbox payment completed; order advanced to washing."
            : "Payment confirmed; order advanced to washing.";
        if (method == "GCash" && !receiptDelivered)
            message += " Receipt email delivery failed; check the server logs and email configuration.";

        return Results.Ok(ActionResponse(
            order,
            message,
            finalTotal));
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
        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });

        return Results.Ok(ActionResponse(order, qrIssued ? "Order is ready; a one-time pickup QR was issued." : "Order status advanced.", PickupQrIssued: qrIssued));
    }

    private static async Task<IResult> ManualReleaseOrderAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var order = await GetTrackedOrderAsync(db, orderCode, cancellationToken, includePayments: true);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        
        // Only allow manual release for walk-in customers
        if (order.Source != "walk_in")
            return Results.Conflict(new { error = "Manual release is only available for walk-in orders. Use QR code scanning for online bookings." });
        
        if (order.Status.Code != "ready_for_pickup")
            return Results.Conflict(new { error = "Order must be in 'Ready for Pickup' status before release." });
        
        // Check payment confirmation
        var confirmedPayment = order.Payments
            .Where(payment => payment.Status == "confirmed")
            .OrderByDescending(payment => payment.CreatedAt)
            .FirstOrDefault();
        if (confirmedPayment is null)
            return Results.Conflict(new { error = "Payment must be confirmed before release." });

        var released = await db.OrderStatuses.SingleOrDefaultAsync(status => status.Code == "released", cancellationToken);
        if (released is null)
            return Results.Problem("Released order status is not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var actorId = GetActorId(principal);
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        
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
            Reason = "Walk-in order manually released by staff.",
            ChangedAt = now,
        });
        await AddTransitionNotificationsAsync(db, order, previousStatus, released, actorId, now, cancellationToken);
        AddAudit(db, actorId, order, "pickup.manual_release", new { order.OrderCode, source = order.Source });

        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });
        
        return Results.Ok(ActionResponse(order, "Walk-in order released successfully."));
    }

    private static async Task<IResult> VerifyPickupAsync(
        RedeemPickupRequest request,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token) || request.Token.Length > 256)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["token"] = ["Enter a valid pickup QR token."] });

        var tokenHash = HashToken(request.Token.Trim());
        var token = await db.PickupTokens.AsNoTracking()
            .Include(item => item.Order)
                .ThenInclude(order => order.Status)
            .Include(item => item.Order)
                .ThenInclude(order => order.Payments)
            .SingleOrDefaultAsync(item => item.TokenHash == tokenHash, cancellationToken);
        if (token is null) return Results.NotFound(new { error = "Pickup QR is invalid." });
        if (token.UsedAt is not null)
        {
            return Results.Conflict(new
            {
                error = "This pickup QR has already been used.",
                tokenUsed = true,
                orderCode = token.Order.OrderCode,
                customerName = token.Order.CustomerNameSnapshot,
                status = token.Order.Status.Name,
                releasedAt = token.UsedAt,
            });
        }
        if (token.RevokedAt is not null) return Results.Conflict(new { error = "This pickup QR is no longer valid." });
        if (token.ExpiresAt <= DateTimeOffset.UtcNow)
            return Results.Json(new { error = "This pickup QR has expired." }, statusCode: StatusCodes.Status410Gone);

        var order = token.Order;
        if (order.Status.Code != "ready_for_pickup")
            return Results.Conflict(new { error = "Order is not ready for pickup." });

        var confirmedPayment = order.Payments
            .Where(payment => payment.Status == "confirmed")
            .OrderByDescending(payment => payment.CreatedAt)
            .FirstOrDefault();
        if (confirmedPayment is null)
            return Results.Conflict(new { error = "Payment must be confirmed before release." });

        return Results.Ok(new
        {
            orderCode = order.OrderCode,
            customerName = order.CustomerNameSnapshot,
            service = order.ServiceNameSnapshot,
            estimatedWeightKg = order.EstimatedWeightKg,
            actualWeightKg = order.ActualWeightKg,
            finalTotal = confirmedPayment.Amount,
            status = order.Status.Name,
            isPaid = true,
            expiresAt = token.ExpiresAt,
        });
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
        await AddTransitionNotificationsAsync(db, order, previousStatus, released, actorId, now, cancellationToken);
        AddAudit(db, actorId, order, "pickup.qr_redeemed", new { order.OrderCode, token.PickupTokenId });

        if (!await SaveAndCommitAsync(db, transaction, cancellationToken))
            return Results.Conflict(new { error = "The order changed while you were processing it. Refresh and try again." });
        return Results.Ok(new PickupRedeemResponse(order.OrderCode, released.Name, order.CustomerNameSnapshot, now));
    }

    private static async Task<Order?> GetTrackedOrderAsync(
        LaundryGoDbContext db,
        string orderCode,
        CancellationToken cancellationToken,
        bool includeAddOns = false,
        bool includePayments = false)
    {
        var query = db.Orders.Include(order => order.Status).AsQueryable();
        if (includeAddOns)
            query = query.Include(order => order.AddOns);
        if (includePayments)
            query = query.Include(order => order.Payments);
        return await query.SingleOrDefaultAsync(order => order.OrderCode == orderCode, cancellationToken);
    }

    private static async Task ChangeStatusAsync(
        LaundryGoDbContext db,
        Order order,
        string toCode,
        long actorId,
        string? reason,
        DateTimeOffset changedAt,
        CancellationToken cancellationToken,
        Payment? payment = null)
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
        await AddTransitionNotificationsAsync(db, order, from, to, actorId, changedAt, cancellationToken, payment);
    }

    private static async Task AddTransitionNotificationsAsync(
        LaundryGoDbContext db,
        Order order,
        OrderStatus from,
        OrderStatus to,
        long actorId,
        DateTimeOffset changedAt,
        CancellationToken cancellationToken,
        Payment? payment = null)
    {
        var actorName = await db.Users.AsNoTracking()
            .Where(user => user.UserId == actorId)
            .Select(user => user.FullName)
            .SingleOrDefaultAsync(cancellationToken) ?? "LaundryGo staff";
        var staffAndOwnerIds = await db.Users.AsNoTracking()
            .Where(user => user.IsActive
                && user.UserId != actorId
                && (user.RoleId == RoleIds.Staff || user.RoleId == RoleIds.Owner))
            .Select(user => user.UserId)
            .ToListAsync(cancellationToken);
        var title = payment?.Method == "GCash" ? "GCash Payment Confirmed" : to.Code switch
        {
            "received" => "Booking Accepted",
            "weighed" => "Laundry Weighed",
            "paid" => "Payment Confirmed",
            "ready_for_pickup" => "Order Ready for Pickup",
            "released" => "Laundry Released",
            "rejected" => "Booking Rejected",
            _ => "Order Status Updated",
        };
        var message = payment is not null
            ? $"{payment.Method} payment of ₱{payment.Amount:0.00} confirmed for Order #{order.OrderCode}"
                + (string.IsNullOrWhiteSpace(payment.Reference) ? "" : $" (Ref: {payment.Reference})")
                + $". Updated by {actorName}."
            : $"Order {order.OrderCode} for {order.CustomerNameSnapshot} moved from {from.Name} to {to.Name}. Updated by {actorName}.";

        foreach (var userId in staffAndOwnerIds)
        {
            db.Notifications.Add(new Notification
            {
                UserId = userId,
                OrderId = order.OrderId,
                TriggeredByUserId = actorId,
                Title = title,
                Message = message,
                CreatedAt = changedAt,
            });
        }

        if (order.CustomerUserId is long customerId)
        {
            db.Notifications.Add(new Notification
            {
                UserId = customerId,
                OrderId = order.OrderId,
                TriggeredByUserId = actorId,
                Title = title,
                Message = message,
                CreatedAt = changedAt,
            });
        }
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

    private static StaffOrderDetail ToDetail(Order order)
    {
        var estimated = order.EstimatedTotal;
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
                .Select(item => new StaffPaymentItem(item.Amount, item.Method, item.Status, item.Reference, item.ConfirmedAt, item.CreatedAt, item.SenderPhone, item.SubmissionNote))
                .ToArray(),
            order.CreatedAt);
    }

    private static decimal FinalTotal(Order order, decimal weight) => decimal.Round(
        order.PricePerKgSnapshot * weight * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
            + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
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

    private static string? NormalizeWalkInPhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var phone = System.Text.RegularExpressions.Regex.Replace(value.Trim(), @"[\s()\-]", "");
        return phone.StartsWith("+63", StringComparison.Ordinal) ? "0" + phone[3..] : phone;
    }

    private static string? NormalizePaymentMethod(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (value.Equals("cash", StringComparison.OrdinalIgnoreCase)) return "Cash";
        if (value.Equals("gcash", StringComparison.OrdinalIgnoreCase)) return "GCash";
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
