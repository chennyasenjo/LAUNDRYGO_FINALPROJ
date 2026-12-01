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
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static class OrderEndpoints
{
    private const string PendingStatusCode = "pending_approval";

    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/services", GetServicesAsync)
            .AllowAnonymous()
            .WithTags("Catalog");

        endpoints.MapGet("/api/add-ons", GetAddOnsAsync)
            .AllowAnonymous()
            .WithTags("Catalog");

        var customerOrders = endpoints.MapGroup("/api/orders")
            .WithTags("Customer Orders")
            .RequireAuthorization(policy => policy.RequireRole("customer"));

        customerOrders.MapPost("", CreateOrderAsync);
        customerOrders.MapGet("/mine", GetMyOrdersAsync);
        customerOrders.MapPost("/{orderCode}/pickup-qr", GetOrIssuePickupQrAsync);
        return endpoints;
    }

    private static async Task<IResult> GetServicesAsync(LaundryGoDbContext db, CancellationToken cancellationToken)
    {
        var services = await db.Services.AsNoTracking()
            .Where(service => service.IsActive)
            .OrderBy(service => service.ServiceId)
            .Select(service => new ServiceCatalogResponse(
                service.ServiceId,
                service.Code,
                service.Name,
                service.Description,
                service.PricePerKg,
                service.TurnaroundHours))
            .ToListAsync(cancellationToken);

        return Results.Ok(services);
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
                addOn.PricePerLoad))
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
        var errors = ValidateOrder(request, minimumWeightKg, maximumWeightKg);
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Results.Unauthorized();

        var customer = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(user => user.UserId == userId && user.IsActive && user.Role.Code == "customer", cancellationToken);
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

        var pendingStatus = await db.OrderStatuses.AsNoTracking()
            .SingleOrDefaultAsync(status => status.Code == PendingStatusCode, cancellationToken);
        if (pendingStatus is null)
            return Results.Problem("Order statuses are not configured.", statusCode: StatusCodes.Status500InternalServerError);

        var now = DateTimeOffset.UtcNow;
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

        var estimatedTotal = decimal.Round(
            (service.PricePerKg * request.EstimatedWeightKg) + addOns.Sum(addOn => addOn.PricePerLoad),
            2,
            MidpointRounding.AwayFromZero);
        var staffAndOwners = await db.Users.AsNoTracking()
            .Where(user => user.IsActive && (user.Role.Code == "staff" || user.Role.Code == "owner"))
            .Select(user => user.UserId)
            .ToListAsync(cancellationToken);

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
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
            .Include(order => order.Service)
            .Include(order => order.Status)
            .Include(order => order.AddOns).ThenInclude(orderAddOn => orderAddOn.AddOn)
            .Include(order => order.PickupTokens)
            .Include(order => order.StatusHistory).ThenInclude(history => history.ToStatus)
            .Include(order => order.Payments)
            .AsSplitQuery()
            .OrderByDescending(order => order.CreatedAt)
            .ToListAsync(cancellationToken);

        var responses = orders.Select(order => ToResponse(
            order,
            order.Status.Name,
            order.StatusHistory.OrderBy(history => history.ChangedAt)
                .Select(history => new OrderStatusEventResponse(history.ToStatus.Name, history.ChangedAt, history.Reason))
                .ToArray(),
            decimal.Round(
                order.PricePerKgSnapshot * order.EstimatedWeightKg + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                2,
                MidpointRounding.AwayFromZero),
            ActivePickupQrValue(order, dataProtection.CreateProtector("LaundryGo.PickupToken.v1"))))
            .ToArray();

        return Results.Ok(responses);
    }

    private static async Task<IResult> GetOrIssuePickupQrAsync(
        string orderCode,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        IDataProtectionProvider dataProtection,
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

        var now = DateTimeOffset.UtcNow;
        var active = await db.PickupTokens.AsNoTracking()
            .Where(token => token.OrderId == order.OrderId && token.UsedAt == null && token.RevokedAt == null && token.ExpiresAt > now)
            .OrderByDescending(token => token.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);
        var protector = dataProtection.CreateProtector("LaundryGo.PickupToken.v1");
        if (active is not null)
        {
            try
            {
                return Results.Ok(new PickupQrResponse(order.OrderCode, protector.Unprotect(active.ProtectedToken), active.ExpiresAt));
            }
            catch (CryptographicException)
            {
                return Results.Problem("Pickup QR could not be read. Ask staff to reissue it.", statusCode: StatusCodes.Status500InternalServerError);
            }
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.PickupTokens
            .Where(token => token.OrderId == order.OrderId && token.UsedAt == null && token.RevokedAt == null && token.ExpiresAt <= now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, now), cancellationToken);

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
        decimal? finalTotal = order.ActualWeightKg is { } actualWeight
            ? decimal.Round(
                order.PricePerKgSnapshot * actualWeight + order.AddOns.Sum(addOn => addOn.PriceSnapshot),
                2,
                MidpointRounding.AwayFromZero)
            : null;

        return new(
            order.OrderCode,
            order.ServiceNameSnapshot,
            status,
            order.EstimatedWeightKg,
            estimatedTotal,
            order.RequestedAt,
            order.BagsCount,
            order.PreferredPaymentMethod,
            order.Notes,
            order.AddOns.Select(addOn => addOn.NameSnapshot).ToArray(),
            pickupQrValue,
            history,
            order.CreatedAt,
            order.ServiceId,
            order.PricePerKgSnapshot,
            order.ActualWeightKg,
            finalTotal,
            order.EstimatedReadyAt,
            confirmedPayment is null ? "unpaid" : "paid",
            order.Payments.Where(payment => payment.Status == "confirmed").Sum(payment => payment.Amount),
            confirmedPayment?.ConfirmedAt,
            confirmedPayment?.Method ?? order.PreferredPaymentMethod,
            order.UpdatedAt,
            order.AddOns.Select(addOn => new OrderAddOnResponse(addOn.NameSnapshot, addOn.PriceSnapshot)).ToArray());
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
        decimal maximumWeightKg)
    {
        var errors = new Dictionary<string, string[]>();
        void Add(string key, string message) => errors[key] = [message];

        if (string.IsNullOrWhiteSpace(request.ServiceCode) || request.ServiceCode.Length > 64)
            Add("serviceCode", "Choose a valid laundry service.");
        if (request.EstimatedWeightKg < minimumWeightKg || request.EstimatedWeightKg > maximumWeightKg)
            Add("estimatedWeightKg", $"Estimated weight must be between {minimumWeightKg} and {maximumWeightKg} kg.");
        if (request.RequestedAt is null)
            Add("requestedAt", "Choose a drop-off date and time.");
        else if (request.RequestedAt <= DateTimeOffset.UtcNow)
            Add("requestedAt", "Choose a future drop-off date and time.");
        if (request.BagsCount is < 0)
            Add("bagsCount", "Bag or item count cannot be negative.");
        if (request.Notes?.Length > 2000)
            Add("notes", "Instructions must be 2000 characters or fewer.");
        if (!IsPaymentMethod(request.PreferredPaymentMethod))
            Add("preferredPaymentMethod", "Choose Cash, GCash, or Maya.");
        if (request.AddOnCodes?.Count > 20)
            Add("addOnCodes", "Choose no more than 20 add-ons.");
        if (request.AddOnCodes?.Any(string.IsNullOrWhiteSpace) == true)
            Add("addOnCodes", "Add-on codes must be valid.");

        return errors;
    }

    private static bool IsPaymentMethod(string? value) =>
        value is not null && (value.Equals("cash", StringComparison.OrdinalIgnoreCase)
            || value.Equals("gcash", StringComparison.OrdinalIgnoreCase)
            || value.Equals("maya", StringComparison.OrdinalIgnoreCase));

    private static string NormalizePaymentMethod(string value) =>
        value.Equals("cash", StringComparison.OrdinalIgnoreCase) ? "Cash"
        : value.Equals("gcash", StringComparison.OrdinalIgnoreCase) ? "GCash"
        : "Maya";
}
