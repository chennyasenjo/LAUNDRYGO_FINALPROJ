using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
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

public static class OrderEndpoints
{
    private const string PendingStatusCode = "pending_approval";
    private const int BookingWindowDays = 15;
    private static readonly TimeSpan ShopUtcOffset = TimeSpan.FromHours(8);

    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/services", GetServicesAsync)
            .AllowAnonymous()
            .WithTags("Catalog");
        endpoints.MapGet("/api/services/{serviceId:int}/photo", GetServicePhotoAsync)
            .AllowAnonymous()
            .WithTags("Catalog");

        endpoints.MapGet("/api/add-ons", GetAddOnsAsync)
            .AllowAnonymous()
            .WithTags("Catalog");

        endpoints.MapGet("/api/receipts/gcash/download", DownloadGcashReceiptAsync)
            .AllowAnonymous()
            .WithTags("Receipts");

        var customerOrders = endpoints.MapGroup("/api/orders")
            .WithTags("Customer Orders")
            .RequireAuthorization(policy => policy.RequireRole("customer"));

        customerOrders.MapPost("", CreateOrderAsync);
        customerOrders.MapGet("/mine", GetMyOrdersAsync);
        customerOrders.MapPost("/{orderCode}/payments/gcash-reference", SubmitGcashReferenceAsync);
        customerOrders.MapPost("/{orderCode}/payments/gcash-sandbox", StaffOrderEndpoints.CompleteSandboxGcashPaymentAsync);
        customerOrders.MapPost("/{orderCode}/pickup-qr", GetOrIssuePickupQrAsync);
        return endpoints;
    }

    private static async Task<IResult> DownloadGcashReceiptAsync(
        string token,
        GcashReceiptDownloadTokenService receiptTokens,
        LaundryGoDbContext db,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        if (!receiptTokens.TryRead(token, out var claims))
            return Results.NotFound();

        var payment = await db.Payments.AsNoTracking()
            .Include(item => item.Order)
            .SingleOrDefaultAsync(item =>
                item.PaymentId == claims.PaymentId
                && item.OrderId == claims.OrderId
                && item.Status == "confirmed"
                && item.Method == "GCash",
                cancellationToken);
        if (payment is null) return Results.NotFound();

        var html = GcashReceiptTemplate.RenderDownload(payment.Order, payment);
        var safeOrderNumber = string.Concat(payment.Order.OrderCode.Select(character =>
            char.IsLetterOrDigit(character) || character is '-' or '_' ? character : '_'));
        httpContext.Response.Headers.CacheControl = "private, no-store";
        return Results.File(
            Encoding.UTF8.GetBytes(html),
            "text/html; charset=utf-8",
            $"LaundryGo-Receipt-{safeOrderNumber}.html");
    }

    private static async Task<IResult> GetServicesAsync(
        LaundryGoDbContext db,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        httpContext.Response.Headers.CacheControl = "no-store";
        var records = await db.Services.AsNoTracking()
            .Where(service => service.IsActive)
            .OrderBy(service => service.ServiceId)
            .Select(service => new
            {
                service.ServiceId,
                service.Code,
                service.Name,
                service.Description,
                service.PricePerKg,
                service.MinimumWeightKg,
                service.TurnaroundHours,
                service.PhotoVersion,
                HasPhoto = service.PhotoData != null,
            })
            .ToListAsync(cancellationToken);

        var services = records.Select(service => new ServiceCatalogResponse(
            service.ServiceId,
            service.Code,
            service.Name,
            service.Description,
            service.PricePerKg,
            service.TurnaroundHours,
            service.HasPhoto
                ? $"/api/services/{service.ServiceId}/photo?v={service.PhotoVersion?.ToString("N") ?? "legacy"}"
                : null,
            service.MinimumWeightKg));
        return Results.Ok(services);
    }

    private static async Task<IResult> GetServicePhotoAsync(
        int serviceId,
        LaundryGoDbContext db,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var photo = await db.Services.AsNoTracking()
            .Where(service => service.ServiceId == serviceId)
            .Select(service => new { service.PhotoData, service.PhotoContentType })
            .SingleOrDefaultAsync(cancellationToken);
        if (photo is null || photo.PhotoData is not { Length: > 0 } || string.IsNullOrWhiteSpace(photo.PhotoContentType))
            return Results.NotFound();

        httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return Results.File(photo.PhotoData, photo.PhotoContentType);
    }

    private static async Task<IResult> GetAddOnsAsync(LaundryGoDbContext db, CancellationToken cancellationToken)
    {
        var addOns = await db.AddOns.AsNoTracking()
            .Where(addOn => addOn.IsActive)
            .OrderBy(addOn => addOn.AddOnId)
            .Select(addOn => new AddOnCatalogResponse(
                addOn.AddOnId,
                addOn.Code,
                addOn.Name,
                addOn.PricePerLoad,
                addOn.Description,
                addOn.IsActive,
                addOn.Unit))
            .ToListAsync(cancellationToken);

        return Results.Ok(addOns);
    }

    private static async Task<IResult> CreateOrderAsync(
        CreateOrderRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var shopSettings = await ShopSettingsEndpoints.ReadSettingsAsync(db, cancellationToken);
        if (!shopSettings.AcceptingBookings)
            return Results.Conflict(new { error = "The shop is not currently accepting bookings." });

        var defaultBookingRules = ShopSettingsDefaults.Create().BookingRules;
        var bookingRules = shopSettings.BookingRules ?? defaultBookingRules;
        var minimumWeightKg = bookingRules.MinimumOrderKg ?? defaultBookingRules.MinimumOrderKg ?? 0.5m;
        var maximumWeightKg = bookingRules.MaximumWeightKg ?? defaultBookingRules.MaximumWeightKg ?? 50m;
        var now = DateTimeOffset.UtcNow;
        var errors = ValidateOrder(request, minimumWeightKg, maximumWeightKg, now);
        if (request.RequestedAt is { } scheduledAt)
        {
            var scheduleError = ValidateBookingSchedule(scheduledAt, shopSettings, bookingRules, now);
            if (scheduleError is not null)
                errors["requestedAt"] = [scheduleError];
        }
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);
        if (request.PreferredPaymentMethod!.Equals("gcash", StringComparison.OrdinalIgnoreCase))
        {
            var settings = await ShopSettingsEndpoints.ReadSettingsAsync(db, cancellationToken);
            if (string.IsNullOrWhiteSpace(settings.GcashNumber))
                return Results.Conflict(new { error = "GCash payments are not configured by the shop." });
        }

        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();

        var customer = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(user => user.UserId == userId && user.IsActive && user.RoleId == RoleIds.Customer, cancellationToken);
        if (customer is null)
            return Results.Unauthorized();

        var serviceCode = request.ServiceCode!.Trim().ToLowerInvariant();
        var service = await db.Services.AsNoTracking()
            .SingleOrDefaultAsync(item => item.Code == serviceCode && item.IsActive, cancellationToken);
        if (service is null)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["serviceCode"] = ["Choose an available laundry service."],
            });
        }
        var serviceMinimumWeightKg = Math.Max(minimumWeightKg, service.MinimumWeightKg);
        if (request.EstimatedWeightKg < serviceMinimumWeightKg)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["estimatedWeightKg"] = [$"Estimated weight must be between {serviceMinimumWeightKg} and {maximumWeightKg} kg for this service."],
            });
        }

        var addOnCodes = (request.AddOnCodes ?? Array.Empty<string>())
            .Select(code => code.Trim().ToLowerInvariant())
            .ToArray();
        if (addOnCodes.Distinct(StringComparer.Ordinal).Count() != addOnCodes.Length)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["addOnCodes"] = ["Each add-on can only be selected once."],
            });
        }

        var addOns = addOnCodes.Length == 0
            ? []
            : await db.AddOns.AsNoTracking()
                .Where(addOn => addOnCodes.Contains(addOn.Code) && addOn.IsActive)
                .OrderBy(addOn => addOn.AddOnId)
                .ToListAsync(cancellationToken);
        if (addOns.Count != addOnCodes.Length)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["addOnCodes"] = ["One or more selected add-ons are unavailable."],
            });
        }

        var todayInManila = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow,
            TimeZoneInfo.FindSystemTimeZoneById("Asia/Manila")).DateTime);
        var promotion = SeasonalPromotionCatalog.Find(request.PromotionCode);
        if (request.PromotionCode is not null && promotion is null)
            return Results.Conflict(new { error = "This promotion is not available." });
        var promotionSelected = promotion is not null;
        if (promotion is not null && (promotion.StartsOn > todayInManila || promotion.EndsOn < todayInManila))
        {
            return Results.Conflict(new { error = "This promotion has ended or is no longer available. Refresh and review your booking total." });
        }
        if (promotion?.MinimumBags is int minimumBags && request.BagsCount.GetValueOrDefault() < minimumBags)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["bagsCount"] = [$"{promotion.Title} needs at least {minimumBags} bags/items."],
            });
        }
        if (promotion?.ServiceCode is { } requiredServiceCode
            && !string.Equals(service.Code, requiredServiceCode, StringComparison.OrdinalIgnoreCase))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["serviceCode"] = [$"{promotion.Title} applies to Heavy Laundry service only."],
            });
        }
        var discountPercent = promotion?.DiscountPercent ?? 0m;
        var discountAmount = promotionSelected
            ? decimal.Round(service.PricePerKg * request.EstimatedWeightKg * discountPercent / 100m, 2, MidpointRounding.AwayFromZero)
            : 0m;

        var pendingStatus = await db.OrderStatuses.AsNoTracking()
            .SingleOrDefaultAsync(status => status.Code == PendingStatusCode, cancellationToken);
        if (pendingStatus is null)
            return Results.Problem("Order statuses are not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var estimatedTotal = decimal.Round(
            (service.PricePerKg * request.EstimatedWeightKg) - discountAmount + addOns.Sum(addOn => addOn.PricePerLoad),
            2,
            MidpointRounding.AwayFromZero);
        var requestedAt = request.RequestedAt!.Value;
        var order = new Order
        {
            OrderCode = $"LG-{now:yyyyMMdd}-{Guid.NewGuid():N}"[..28].ToUpperInvariant(),
            CustomerUserId = customer.UserId,
            CreatedByUserId = customer.UserId,
            OrderStatusId = pendingStatus.OrderStatusId,
            ServiceId = service.ServiceId,
            CustomerNameSnapshot = customer.FullName,
            CustomerPhoneSnapshot = customer.Phone ?? string.Empty,
            ServiceNameSnapshot = service.Name,
            PricePerKgSnapshot = service.PricePerKg,
            EstimatedWeightKg = request.EstimatedWeightKg,
            EstimatedTotal = estimatedTotal,
            PromotionTitleSnapshot = promotionSelected ? promotion!.Title.Trim() : null,
            PromotionDiscountPercent = promotionSelected ? discountPercent : null,
            PromotionDiscountAmount = discountAmount,
            BagsCount = request.BagsCount,
            PreferredPaymentMethod = NormalizePaymentMethod(request.PreferredPaymentMethod!),
            Source = "online",
            RequestedAt = requestedAt,
            EstimatedReadyAt = requestedAt.AddHours(service.TurnaroundHours),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
            AddOns = addOns.Select(addOn => new OrderAddOn
            {
                AddOnId = addOn.AddOnId,
                NameSnapshot = addOn.Name,
                PriceSnapshot = addOn.PricePerLoad,
            }).ToList(),
        };

        var staffAndOwners = await db.Users.AsNoTracking()
            .Where(user => user.IsActive && (user.RoleId == RoleIds.Staff || user.RoleId == RoleIds.Owner))
            .Select(user => user.UserId)
            .ToListAsync(cancellationToken);

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (bookingRules.OrdersPerDay is int ordersPerDay)
        {
            var requestedDate = DateOnly.FromDateTime(requestedAt.ToOffset(ShopUtcOffset).DateTime);
            var lockResource = $"LaundryGo.OrderCapacity.{requestedDate:yyyyMMdd}";
            var lockResultParameter = new SqlParameter("@LockResult", System.Data.SqlDbType.Int)
            {
                Direction = System.Data.ParameterDirection.Output,
            };
            await db.Database.ExecuteSqlRawAsync(
                "DECLARE @ReturnCode int; EXEC @ReturnCode = sys.sp_getapplock @Resource = @Resource, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 10000; SET @LockResult = @ReturnCode;",
                [new SqlParameter("@Resource", lockResource), lockResultParameter],
                cancellationToken);
            var lockResult = Convert.ToInt32(lockResultParameter.Value);
            if (lockResult < 0)
                return Results.Conflict(new { error = "Booking capacity for the selected date is busy. Please try again." });

            var dayStart = new DateTimeOffset(requestedDate.ToDateTime(TimeOnly.MinValue), ShopUtcOffset);
            var dayEnd = dayStart.AddDays(1);
            var existingBookings = await db.Orders.CountAsync(order =>
                order.RequestedAt >= dayStart
                && order.RequestedAt < dayEnd
                && order.Status.Code != "rejected",
                cancellationToken);
            if (existingBookings >= ordersPerDay)
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["requestedAt"] = [$"The shop has reached its limit of {ordersPerDay} bookings for this date. Choose another date."],
                });
        }

        db.Orders.Add(order);
        await db.SaveChangesAsync(cancellationToken);

        db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.OrderId,
            FromStatusId = null,
            ToStatusId = pendingStatus.OrderStatusId,
            ChangedByUserId = customer.UserId,
            Reason = "Booking submitted.",
            ChangedAt = now,
        });
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = customer.UserId,
            ActionCode = "order.created",
            EntityType = "Order",
            EntityId = order.OrderCode,
            AfterJson = JsonSerializer.Serialize(new
            {
                order.OrderCode,
                service.Code,
                order.EstimatedWeightKg,
                order.RequestedAt,
                order.PreferredPaymentMethod,
                estimatedTotal,
                order.PromotionTitleSnapshot,
                order.PromotionDiscountPercent,
                order.PromotionDiscountAmount,
            }),
            CreatedAt = now,
        });
        foreach (var staffId in staffAndOwners)
        {
            db.Notifications.Add(new Notification
            {
                UserId = staffId,
                OrderId = order.OrderId,
                TriggeredByUserId = customer.UserId,
                Title = "New Order Booking",
                Message = $"A new booking ({order.OrderCode}) is waiting for approval.",
                CreatedAt = now,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Results.Json(ToResponse(order, pendingStatus.Name,
                [new OrderStatusEventResponse(pendingStatus.Name, now, "Booking submitted.")], estimatedTotal, null),
            statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> GetMyOrdersAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IDataProtectionProvider dataProtection,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();

        var orders = await db.Orders.AsNoTracking()
            .Where(order => order.CustomerUserId == userId)
            .Include(order => order.Status)
            .Include(order => order.AddOns).ThenInclude(orderAddOn => orderAddOn.AddOn)
            .Include(order => order.PickupTokens)
            .Include(order => order.StatusHistory).ThenInclude(history => history.ToStatus)

            .Include(order => order.Payments)
            .AsSplitQuery()

            .Include(order => order.StatusHistory).ThenInclude(history => history.ChangedBy)
            .Include(order => order.Payments)
            .AsSplitQuery()
            .OrderByDescending(order => order.CreatedAt)
            .ToListAsync(cancellationToken);

        var responses = orders.Select(order => ToResponse(
            order,
            order.Status.Name,
            order.StatusHistory.OrderBy(history => history.ChangedAt)
                .Select(history => new OrderStatusEventResponse(
                    history.ToStatus.Name,
                    history.ChangedAt,
                    history.Reason,
                    history.ChangedBy?.FullName))
                .ToArray(),
            order.EstimatedTotal,
            ActivePickupQrValue(order, dataProtection.CreateProtector("LaundryGo.PickupToken.v1"))))
            .ToArray();

        return Results.Ok(responses);
    }

    private static async Task<IResult> SubmitGcashReferenceAsync(
        string orderCode,
        SubmitGcashReferenceRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var reference = request.ReferenceNumber?.Trim().ToUpperInvariant();
        var senderPhone = NormalizeSenderPhone(request.SenderPhone);
        var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(reference) || !Regex.IsMatch(reference, @"^[A-Za-z0-9-]{6,32}$"))
            errors["referenceNumber"] = ["Enter a valid GCash reference number using 6 to 32 letters, numbers, or dashes."];
        if (!string.IsNullOrWhiteSpace(request.SenderPhone)
            && (senderPhone is null || !Regex.IsMatch(senderPhone, @"^[+]?\d{7,16}$")))
            errors["senderPhone"] = ["Enter a valid sender mobile number."];
        if (request.Note?.Length > 500)
            errors["note"] = ["Payment note must be 500 characters or fewer."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId))
            return Results.Unauthorized();

        var settings = await ShopSettingsEndpoints.ReadSettingsAsync(db, cancellationToken);
        if (string.IsNullOrWhiteSpace(settings.GcashNumber))
            return Results.Conflict(new { error = "GCash payments are not configured by the shop." });

        await using var transaction = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable,
            cancellationToken);
        var order = await db.Orders
            .Include(item => item.Status)
            .Include(item => item.AddOns)
            .Include(item => item.Payments)
            .SingleOrDefaultAsync(item => item.OrderCode == orderCode && item.CustomerUserId == customerId, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.PreferredPaymentMethod != "GCash")
            return Results.Conflict(new { error = "This order is not set to pay by GCash." });
        if (order.Status.Code != "weighed" || order.ActualWeightKg is null)
            return Results.Conflict(new { error = "The final laundry weight must be recorded before submitting payment." });
        if (order.Payments.Any(payment => payment.Status == "confirmed"))
            return Results.Conflict(new { error = "Payment for this order is already confirmed." });
        if (await db.Payments.AnyAsync(payment =>
                payment.OrderId != order.OrderId
                && payment.Method == "GCash"
                && payment.Status == "confirmed"
                && payment.Reference != null
                && payment.Reference.ToUpper() == reference,
                cancellationToken))
            return Results.Conflict(new { error = "This GCash reference has already been confirmed for another order." });

        var amount = decimal.Round(
            order.PricePerKgSnapshot * order.ActualWeightKg.Value * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
                + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
            2,
            MidpointRounding.AwayFromZero);
        var now = DateTimeOffset.UtcNow;
        var pendingPayment = order.Payments
            .Where(payment => payment.Method == "GCash" && payment.Status == "pending")
            .OrderByDescending(payment => payment.CreatedAt)
            .FirstOrDefault();
        if (pendingPayment is null)
        {
            pendingPayment = new Payment
            {
                OrderId = order.OrderId,
                Amount = amount,
                Method = "GCash",
                Status = "pending",
                Reference = reference,
                SenderPhone = senderPhone,
                SubmissionNote = note,
                CreatedAt = now,
            };
            db.Payments.Add(pendingPayment);
        }
        else
        {
            pendingPayment.Amount = amount;
            pendingPayment.Reference = reference;
            pendingPayment.SenderPhone = senderPhone;
            pendingPayment.SubmissionNote = note;
            pendingPayment.CreatedAt = now;
        }

        if (settings.NotifyPayment)
        {
            var staffAndOwnerIds = await db.Users.AsNoTracking()
                .Where(user => user.IsActive && (user.RoleId == RoleIds.Staff || user.RoleId == RoleIds.Owner))
                .Select(user => user.UserId)
                .ToListAsync(cancellationToken);
            foreach (var userId in staffAndOwnerIds)
            {
                db.Notifications.Add(new Notification
                {
                    UserId = userId,
                    OrderId = order.OrderId,
                    TriggeredByUserId = customerId,
                    Title = "GCash Payment Submitted",
                    Message = $"New GCash payment submitted for Order #{order.OrderCode} (Ref: {reference}).",
                    CreatedAt = now,
                });
            }
        }

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = customerId,
            ActionCode = "payment.gcash_submitted",
            EntityType = "Order",
            EntityId = order.OrderCode,
            AfterJson = JsonSerializer.Serialize(new { amount, reference, senderPhone }),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Results.Ok(new
        {
            orderCode = order.OrderCode,
            method = pendingPayment.Method,
            status = "pending",
            amount = pendingPayment.Amount,
            reference = pendingPayment.Reference,
            submittedAt = pendingPayment.CreatedAt,
        });
    }

    private static async Task<IResult> GetOrIssuePickupQrAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IDataProtectionProvider dataProtection,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();

        var order = await db.Orders.AsNoTracking()
            .Include(item => item.Status)
            .SingleOrDefaultAsync(item => item.OrderCode == orderCode && item.CustomerUserId == userId, cancellationToken);
        if (order is null) return Results.NotFound(new { error = "Order not found." });
        if (order.Status.Code != "ready_for_pickup")
            return Results.Conflict(new { error = "Pickup QR is available only when the order is ready for pickup." });

        var logger = loggerFactory.CreateLogger(nameof(OrderEndpoints));
        var now = DateTimeOffset.UtcNow;
        var active = await db.PickupTokens.AsNoTracking()
            .Where(token => token.OrderId == order.OrderId && token.UsedAt == null && token.RevokedAt == null && token.ExpiresAt > now)
            .OrderByDescending(token => token.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);
        var protector = dataProtection.CreateProtector("LaundryGo.PickupToken.v1");

        string? TryUnprotect(PickupToken token)
        {
            try
            {
                var rawToken = protector.Unprotect(token.ProtectedToken);
                if (!string.IsNullOrWhiteSpace(rawToken)) return rawToken;

                logger.LogWarning(
                    "Pickup token {PickupTokenId} for order {OrderCode} was empty after decryption; it will be reissued.",
                    token.PickupTokenId,
                    order.OrderCode);
            }
            catch (CryptographicException exception)
            {
                logger.LogWarning(
                    exception,
                    "Pickup token {PickupTokenId} for order {OrderCode} could not be decrypted; it will be reissued.",
                    token.PickupTokenId,
                    order.OrderCode);
            }

            return null;
        }

        var activeTokenValue = active is null ? null : TryUnprotect(active);
        if (active is not null && activeTokenValue is not null)
            return Results.Ok(new PickupQrResponse(order.OrderCode, activeTokenValue, active.ExpiresAt));

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (active is not null)
        {
            await db.PickupTokens
                .Where(token => token.PickupTokenId == active.PickupTokenId
                    && token.OrderId == order.OrderId
                    && token.UsedAt == null
                    && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, now), cancellationToken);
        }

        await db.PickupTokens
            .Where(token => token.OrderId == order.OrderId && token.UsedAt == null && token.RevokedAt == null && token.ExpiresAt <= now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, now), cancellationToken);

        var concurrentlyIssued = await db.PickupTokens.AsNoTracking()
            .Where(token => token.OrderId == order.OrderId
                && token.UsedAt == null
                && token.RevokedAt == null
                && token.ExpiresAt > now)
            .OrderByDescending(token => token.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);
        if (concurrentlyIssued is not null)
        {
            var concurrentTokenValue = TryUnprotect(concurrentlyIssued);
            if (concurrentTokenValue is not null)
            {
                await transaction.CommitAsync(cancellationToken);
                return Results.Ok(new PickupQrResponse(order.OrderCode, concurrentTokenValue, concurrentlyIssued.ExpiresAt));
            }

            await db.PickupTokens
                .Where(token => token.PickupTokenId == concurrentlyIssued.PickupTokenId
                    && token.UsedAt == null
                    && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, now), cancellationToken);
        }

        var rawToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var expiresAt = now.AddDays(7);
        db.PickupTokens.Add(new PickupToken
        {
            OrderId = order.OrderId,
            TokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))),
            ProtectedToken = protector.Protect(rawToken),
            ExpiresAt = expiresAt,
            CreatedAt = now,
        });
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = userId,
            ActionCode = "pickup.qr_issued",
            EntityType = "Order",
            EntityId = order.OrderCode,
            CreatedAt = now,
        });

        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.GetBaseException() is Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 })
        {
            await transaction.RollbackAsync(cancellationToken);
            var winner = await db.PickupTokens.AsNoTracking()
                .Where(token => token.OrderId == order.OrderId
                    && token.UsedAt == null
                    && token.RevokedAt == null
                    && token.ExpiresAt > now)
                .OrderByDescending(token => token.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);
            var winnerTokenValue = winner is null ? null : TryUnprotect(winner);
            if (winner is not null && winnerTokenValue is not null)
                return Results.Ok(new PickupQrResponse(order.OrderCode, winnerTokenValue, winner.ExpiresAt));

            return Results.Conflict(new { error = "A pickup QR was issued at the same time. Refresh your orders and try again." });
        }

        return Results.Ok(new PickupQrResponse(order.OrderCode, rawToken, expiresAt));
    }

    private static OrderResponse ToResponse(
        Order order,
        string status,
        IReadOnlyList<OrderStatusEventResponse> history,
        decimal estimatedTotal,
        string? pickupQrValue)
    {

        var confirmedPayment = order.Payments
            .Where(payment => payment.Status == "confirmed")
            .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
            .FirstOrDefault();
        var paidAmount = order.Payments
            .Where(payment => payment.Status == "confirmed")
            .Sum(payment => payment.Amount);
        decimal? finalTotal = order.ActualWeightKg is { } actualWeight
            ? decimal.Round(
                order.PricePerKgSnapshot * actualWeight * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
                    + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                2,
                MidpointRounding.AwayFromZero)
            : null;

        var latestPayment = confirmedPayment
            ?? order.Payments.Where(payment => payment.Status == "pending")
                .OrderByDescending(payment => payment.CreatedAt)
                .FirstOrDefault();
        var paymentStatus = confirmedPayment is not null
            ? "paid"
            : latestPayment?.Status == "pending" ? "pending" : "unpaid";
        return new OrderResponse(
            order.OrderCode,
            order.ServiceNameSnapshot,
            status,
            order.EstimatedWeightKg,
            estimatedTotal,
            order.RequestedAt,
            order.BagsCount,
            order.PreferredPaymentMethod,
            order.Notes,
            order.AddOns.Select(addOn => new OrderAddOnResponse(addOn.NameSnapshot, addOn.PriceSnapshot)).ToArray(),
            pickupQrValue,
            history,
            order.CreatedAt,
            order.ServiceId,
            order.PricePerKgSnapshot,
            order.ActualWeightKg,
            finalTotal,
            order.EstimatedReadyAt,
            paymentStatus,
            paidAmount,
            confirmedPayment?.ConfirmedAt,
            confirmedPayment?.Method ?? latestPayment?.Method ?? order.PreferredPaymentMethod,
            order.UpdatedAt,
            order.AddOns.Select(addOn => new OrderAddOnResponse(addOn.NameSnapshot, addOn.PriceSnapshot)).ToArray(),
            order.Source,
            order.ReleasedAt,
            latestPayment?.Reference,
            confirmedPayment is not null ? paidAmount : latestPayment?.Amount,
            latestPayment?.CreatedAt,
            latestPayment?.SenderPhone,
            latestPayment?.SubmissionNote,
            order.PromotionTitleSnapshot,
            order.PromotionDiscountPercent,
            order.PromotionDiscountAmount);
    }

    private static string? ActivePickupQrValue(Order order, IDataProtector protector)
    {
        var now = DateTimeOffset.UtcNow;
        var token = order.PickupTokens
            .Where(item => item.UsedAt is null && item.RevokedAt is null && item.ExpiresAt > now)
            .OrderByDescending(item => item.CreatedAt)
            .FirstOrDefault();
        if (token is null) return null;

        try
        {
            return protector.Unprotect(token.ProtectedToken);
        }
        catch (System.Security.Cryptography.CryptographicException)
        {
            return null;
        }
    }

    private static Dictionary<string, string[]> ValidateOrder(
        CreateOrderRequest request,
        decimal minimumWeightKg,
        decimal maximumWeightKg,
        DateTimeOffset now)
    {
        var errors = new Dictionary<string, string[]>();
        void Add(string key, string message) => errors[key] = [message];

        if (string.IsNullOrWhiteSpace(request.ServiceCode) || request.ServiceCode.Length > 64)
            Add("serviceCode", "Choose a valid laundry service.");
        if (request.EstimatedWeightKg < minimumWeightKg || request.EstimatedWeightKg > maximumWeightKg)
            Add("estimatedWeightKg", $"Estimated weight must be between {minimumWeightKg} and {maximumWeightKg} kg.");
        if (request.RequestedAt is null)
            Add("requestedAt", "Choose a drop-off date and time.");
        else if (request.RequestedAt <= now)
            Add("requestedAt", "Choose a future drop-off date and time.");
        if (request.BagsCount is < 0)
            Add("bagsCount", "Bag or item count cannot be negative.");
        if (request.Notes?.Length > 2000)
            Add("notes", "Instructions must be 2000 characters or fewer.");
        if (!IsPaymentMethod(request.PreferredPaymentMethod))
            Add("preferredPaymentMethod", "Choose Cash or GCash.");
        if (request.AddOnCodes?.Count > 20)
            Add("addOnCodes", "Choose no more than 20 add-ons.");
        if (request.AddOnCodes?.Any(string.IsNullOrWhiteSpace) == true)
            Add("addOnCodes", "Add-on codes must be valid.");

        return errors;
    }

    private static string? ValidateBookingSchedule(
        DateTimeOffset requestedAt,
        ShopSettingsDocument settings,
        BookingRulesSettings bookingRules,
        DateTimeOffset now)
    {
        var shopNow = now.ToOffset(ShopUtcOffset);
        var shopRequestedAt = requestedAt.ToOffset(ShopUtcOffset);
        var today = DateOnly.FromDateTime(shopNow.DateTime);
        var requestedDate = DateOnly.FromDateTime(shopRequestedAt.DateTime);

        if (requestedDate < today || requestedDate >= today.AddDays(BookingWindowDays))
            return $"Choose a date within the next {BookingWindowDays} calendar days.";

        if (settings.Closures.Any(closure => closure.Date == requestedDate))
            return "The shop is closed on the selected date.";

        var day = shopRequestedAt.DayOfWeek.ToString();
        var schedule = settings.Schedule.FirstOrDefault(item =>
            string.Equals(item.Day, day, StringComparison.OrdinalIgnoreCase));
        if (schedule is null || schedule.IsClosed)
            return "The shop is closed on the selected day.";

        if (!TimeOnly.TryParseExact(schedule.OpensAt, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var opensAt)
            || !TimeOnly.TryParseExact(schedule.ClosesAt, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var closesAt))
            return "The shop's opening hours are not configured correctly for the selected day.";

        var requestedTime = TimeOnly.FromDateTime(shopRequestedAt.DateTime);
        if (requestedTime < opensAt || requestedTime >= closesAt)
            return $"Choose a drop-off time between {schedule.OpensAt} and {schedule.ClosesAt}.";

        if (requestedDate == today && !string.IsNullOrWhiteSpace(bookingRules.SameDayCutoff))
        {
            if (!TimeOnly.TryParseExact(bookingRules.SameDayCutoff, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var cutoff))
                return "The shop's same-day booking cutoff is not configured correctly.";
            if (TimeOnly.FromDateTime(shopNow.DateTime) >= cutoff)
                return "The same-day booking cutoff has passed. Choose another date.";
        }

        return null;
    }

    private static bool IsPaymentMethod(string? value) =>
        value is not null && (value.Equals("cash", StringComparison.OrdinalIgnoreCase)
            || value.Equals("gcash", StringComparison.OrdinalIgnoreCase));

    private static string NormalizePaymentMethod(string value) =>
        value.Equals("cash", StringComparison.OrdinalIgnoreCase) ? "Cash"
        : "GCash";

    private static string? NormalizeSenderPhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var phone = Regex.Replace(value.Trim(), @"[\s()\-]", "");
        return phone.StartsWith("+63", StringComparison.Ordinal) ? "0" + phone[3..] : phone;
    }
}
