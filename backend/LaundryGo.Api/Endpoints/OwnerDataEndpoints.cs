using System.Globalization;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static class OwnerDataEndpoints
{
    private const int MaxServicePhotoBytes = 5 * 1024 * 1024;
    private static readonly TimeSpan ShopTimeZoneOffset = TimeSpan.FromHours(8);

    public static IEndpointRouteBuilder MapOwnerDataEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var owner = endpoints.MapGroup("/api/owner")
            .WithTags("Owner Reports and Configuration")
            .RequireAuthorization("Owner");

        owner.MapGet("/reports", GetReportsAsync);
        owner.MapGet("/audit-logs", GetAuditLogsAsync);
        owner.MapGet("/services", GetServicesAsync);
        owner.MapPost("/services", CreateServiceAsync);
        owner.MapPut("/services/{serviceId:int}", UpdateServiceAsync);
        owner.MapPatch("/services/{serviceId:int}", UpdateServiceAsync);
        owner.MapPatch("/services/{serviceId:int}/active", SetServiceActiveAsync);
        owner.MapDelete("/services/{serviceId:int}", DeleteServiceAsync);
        return endpoints;
    }

    private static async Task<IResult> GetReportsAsync(
        LaundryGoDbContext db,
        DateOnly? from,
        DateOnly? to,
        CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(ShopTimeZoneOffset).DateTime);
        var startDate = from ?? today.AddDays(-29);
        var endDate = to ?? today;
        if (endDate < startDate)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["to"] = ["End date must be on or after the start date."] });
        if (endDate.DayNumber - startDate.DayNumber > 365)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["range"] = ["Choose a date range of no more than 366 days."] });

        var start = new DateTimeOffset(startDate.ToDateTime(TimeOnly.MinValue), ShopTimeZoneOffset);
        var endExclusive = new DateTimeOffset(endDate.AddDays(1).ToDateTime(TimeOnly.MinValue), ShopTimeZoneOffset);
        var orders = await db.Orders.AsNoTracking()
            .Where(order => order.CreatedAt >= start && order.CreatedAt < endExclusive)
            .Select(order => new
            {
                order.OrderId,
                order.OrderCode,
                order.CreatedAt,
                order.CustomerNameSnapshot,
                order.CustomerPhoneSnapshot,
                order.ServiceNameSnapshot,
                order.EstimatedWeightKg,
                order.ActualWeightKg,
                order.PreferredPaymentMethod,
                Status = order.Status.Name,
                ReleasedAt = order.ReleasedAt,
                SubmittedAt = order.StatusHistory.OrderBy(history => history.ChangedAt)
                    .Select(history => (DateTimeOffset?)history.ChangedAt).FirstOrDefault(),
                PaidAmount = order.Payments.Where(payment => payment.Status == "confirmed")
                    .Select(payment => (decimal?)payment.Amount).Sum() ?? 0m,
                PaymentStatus = order.Payments.Any(payment => payment.Status == "confirmed") ? "confirmed"
                    : order.Payments.Any(payment => payment.Status == "pending") ? "pending" : "unpaid",
                PaymentReference = order.Payments.Where(payment => payment.Status == "confirmed")
                    .OrderByDescending(payment => payment.ConfirmedAt ?? payment.CreatedAt)
                    .Select(payment => payment.Reference).FirstOrDefault()
                    ?? order.Payments.Where(payment => payment.Status == "pending")
                        .OrderByDescending(payment => payment.CreatedAt)
                        .Select(payment => payment.Reference).FirstOrDefault(),
                OrderTotal = order.Payments.Where(payment => payment.Status == "confirmed")
                    .Select(payment => (decimal?)payment.Amount).Sum()
                    ?? (order.ActualWeightKg.HasValue
                        ? decimal.Round(order.PricePerKgSnapshot * order.ActualWeightKg.Value * (1m - (order.PromotionDiscountPercent ?? 0m) / 100m)
                            + order.AddOns.Sum(addOn => addOn.PriceSnapshot), 2, MidpointRounding.AwayFromZero)
                        : order.EstimatedTotal),
            })
            .ToListAsync(cancellationToken);

        var daily = orders.GroupBy(order => DateOnly.FromDateTime(order.CreatedAt.ToOffset(ShopTimeZoneOffset).DateTime))
            .ToDictionary(group => group.Key, group => new
            {
                Orders = group.Count(),
                ConfirmedIncome = decimal.Round(group.Sum(order => order.PaidAmount), 2, MidpointRounding.AwayFromZero),
            });
        var buckets = Enumerable.Range(0, endDate.DayNumber - startDate.DayNumber + 1)
            .Select(offset =>
            {
                var date = startDate.AddDays(offset);
                var value = daily.GetValueOrDefault(date);
                return new { Date = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), Orders = value?.Orders ?? 0, ConfirmedIncome = value?.ConfirmedIncome ?? 0m };
            }).ToArray();

        var statusCounts = orders.GroupBy(order => order.Status)
            .OrderBy(group => group.Key)
            .Select(group => new { Status = group.Key, Count = group.Count() })
            .ToArray();
        var completedDurations = orders
            .Where(order => order.ReleasedAt is not null && order.SubmittedAt is not null)
            .Select(order => (order.ReleasedAt!.Value - order.SubmittedAt!.Value).TotalHours)
            .Where(hours => hours >= 0)
            .ToArray();

        return Results.Ok(new
        {
            from = startDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            to = endDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            totals = new
            {
                orders = orders.Count,
                confirmedIncome = decimal.Round(orders.Sum(order => order.PaidAmount), 2, MidpointRounding.AwayFromZero),
                averageProcessingHours = completedDurations.Length == 0 ? (double?)null : Math.Round(completedDurations.Average(), 1),
                releasedOrders = orders.Count(order => order.ReleasedAt is not null),
            },
            statusCounts,
            buckets,
            orders = orders.OrderByDescending(order => order.CreatedAt).Select(order => new
            {
                id = order.OrderCode,
                customer = order.CustomerNameSnapshot,
                phone = order.CustomerPhoneSnapshot,
                service = order.ServiceNameSnapshot,
                weight = order.ActualWeightKg ?? order.EstimatedWeightKg,
                total = order.OrderTotal,
                status = order.Status,
                payment = new { method = order.PreferredPaymentMethod, state = order.PaymentStatus, reference = order.PaymentReference },
                createdAt = order.CreatedAt,
                releasedAt = order.ReleasedAt,
            }).ToArray(),
        });
    }

    private static async Task<IResult> GetAuditLogsAsync(
        LaundryGoDbContext db,
        string? search,
        string? action,
        DateOnly? from,
        DateOnly? to,
        int page = 1,
        int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        if (page < 1) page = 1;
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = db.AuditLogs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(action))
        {
            var actionFilter = action.Trim();
            query = query.Where(item => item.ActionCode == actionFilter);
        }
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(item => item.ActionCode.Contains(term)
                || item.EntityType.Contains(term)
                || (item.EntityId != null && item.EntityId.Contains(term))
                || (item.Actor != null && item.Actor.FullName.Contains(term)));
        }
        if (from is not null)
        {
            var start = new DateTimeOffset(from.Value.ToDateTime(TimeOnly.MinValue), ShopTimeZoneOffset);
            query = query.Where(item => item.CreatedAt >= start);
        }
        if (to is not null)
        {
            var end = new DateTimeOffset(to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue), ShopTimeZoneOffset);
            query = query.Where(item => item.CreatedAt < end);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderByDescending(item => item.CreatedAt).ThenByDescending(item => item.AuditLogId)
            .Skip((Math.Min(page, int.MaxValue / pageSize) - 1) * pageSize)
            .Take(pageSize)
            .Select(item => new
            {
                id = item.AuditLogId,
                actorName = item.Actor == null ? "System" : item.Actor.FullName,
                actorRole = item.Actor == null ? "system"
                    : item.Actor.RoleId == RoleIds.Customer ? "customer"
                    : item.Actor.RoleId == RoleIds.Staff ? "staff"
                    : "owner",
                action = item.ActionCode,
                entityType = item.EntityType,
                entityId = item.EntityId,
                createdAt = item.CreatedAt,
            })
            .ToListAsync(cancellationToken);
        return Results.Ok(new { items, page, pageSize, totalCount = total });
    }

    private static async Task<IResult> GetServicesAsync(LaundryGoDbContext db, CancellationToken cancellationToken)
    {
        var records = await db.Services.AsNoTracking().OrderBy(item => item.Name)
            .Select(item => new
            {
                item.ServiceId,
                item.Code,
                item.Name,
                item.Description,
                item.PricePerKg,
                item.MinimumWeightKg,
                item.TurnaroundHours,
                item.IsActive,
                item.PhotoVersion,
                HasPhoto = item.PhotoData != null,
            })
            .ToListAsync(cancellationToken);
        var items = records.Select(item => new ServiceItem(
            item.ServiceId,
            item.Code,
            item.Name,
            item.Description,
            item.PricePerKg,
            item.MinimumWeightKg,
            item.TurnaroundHours,
            item.IsActive,
            item.HasPhoto ? ServicePhotoUrl(item.ServiceId, item.PhotoVersion) : null));
        return Results.Ok(items);
    }

    private static async Task<IResult> CreateServiceAsync(
        ServiceWriteRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = ValidateService(request);
        var photoError = DecodeServicePhoto(request.PhotoDataUrl, out var photoData, out var photoContentType);
        if (photoError is not null) errors["photo"] = [photoError];
        if (request.RemovePhoto) errors["photo"] = ["A new service cannot remove a photo that has not been added."];
        if (errors.Count != 0) return Results.ValidationProblem(errors);
        var name = request.Name!.Trim();
        if (await db.Services.AnyAsync(item => item.Name == name, cancellationToken))
            return Results.Conflict(new { error = "A service with that name already exists." });

        var now = DateTimeOffset.UtcNow;
        var codeBase = MakeCode(name);
        var code = codeBase;
        for (var suffix = 2; await db.Services.AnyAsync(item => item.Code == code, cancellationToken); suffix++)
            code = $"{codeBase}-{suffix}";
        var service = new Service
        {
            Code = code,
            Name = name,
            Description = NormalizeDescription(request.Description),
            PricePerKg = request.PricePerKg!.Value,
            MinimumWeightKg = request.MinimumWeightKg ?? 0.5m,
            TurnaroundHours = request.TurnaroundHours!.Value,
            IsActive = true,
            PhotoData = photoData,
            PhotoContentType = photoContentType,
            PhotoVersion = photoData is null ? null : Guid.NewGuid(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Services.Add(service);
        AddServiceAudit(db, principal, service, "service.created", null, now);
        await db.SaveChangesAsync(cancellationToken);
        return Results.Created($"/api/owner/services/{service.ServiceId}", ToItem(service));
    }

    private static async Task<IResult> UpdateServiceAsync(
        int serviceId,
        ServiceWriteRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = ValidateService(request);
        var photoError = DecodeServicePhoto(request.PhotoDataUrl, out var photoData, out var photoContentType);
        if (photoError is not null) errors["photo"] = [photoError];
        if (request.RemovePhoto && request.PhotoDataUrl is not null)
            errors["photo"] = ["Choose a photo or remove the current photo, not both."];
        if (errors.Count != 0) return Results.ValidationProblem(errors);
        var service = await db.Services.SingleOrDefaultAsync(item => item.ServiceId == serviceId, cancellationToken);
        if (service is null) return Results.NotFound(new { error = "Service not found." });
        var name = request.Name!.Trim();
        if (await db.Services.AnyAsync(item => item.ServiceId != serviceId && item.Name == name, cancellationToken))
            return Results.Conflict(new { error = "A service with that name already exists." });

        var before = new { service.Name, service.Description, service.PricePerKg, service.MinimumWeightKg, service.TurnaroundHours, service.IsActive, HasPhoto = service.PhotoData is { Length: > 0 } };
        service.Name = name;
        service.Description = NormalizeDescription(request.Description);
        service.PricePerKg = request.PricePerKg!.Value;
        if (request.MinimumWeightKg.HasValue) service.MinimumWeightKg = request.MinimumWeightKg.Value;
        service.TurnaroundHours = request.TurnaroundHours!.Value;
        if (request.RemovePhoto)
        {
            service.PhotoData = null;
            service.PhotoContentType = null;
            service.PhotoVersion = null;
        }
        else if (photoData is not null)
        {
            service.PhotoData = photoData;
            service.PhotoContentType = photoContentType;
            service.PhotoVersion = Guid.NewGuid();
        }
        service.UpdatedAt = DateTimeOffset.UtcNow;
        AddServiceAudit(db, principal, service, "service.updated", JsonSerializer.Serialize(before), service.UpdatedAt);
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToItem(service));
    }

    private static async Task<IResult> SetServiceActiveAsync(
        int serviceId,
        ServiceActiveRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var service = await db.Services.SingleOrDefaultAsync(item => item.ServiceId == serviceId, cancellationToken);
        if (service is null) return Results.NotFound(new { error = "Service not found." });
        if (!request.IsActive && service.IsActive
            && await db.Services.CountAsync(item => item.IsActive, cancellationToken) <= 1)
            return Results.Conflict(new { error = "Keep at least one service active." });
        var before = service.IsActive;
        service.IsActive = request.IsActive;
        service.UpdatedAt = DateTimeOffset.UtcNow;
        AddServiceAudit(db, principal, service, request.IsActive ? "service.activated" : "service.deactivated", JsonSerializer.Serialize(new { isActive = before }), service.UpdatedAt);
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToItem(service));
    }

    private static async Task<IResult> DeleteServiceAsync(
        int serviceId,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var service = await db.Services.SingleOrDefaultAsync(item => item.ServiceId == serviceId, cancellationToken);
        if (service is null) return Results.NotFound(new { error = "Service not found." });
        if (await db.Orders.AnyAsync(order => order.ServiceId == serviceId, cancellationToken))
            return Results.Conflict(new { error = "This service is used by existing orders. Deactivate it instead to preserve order history." });
        if (service.IsActive && await db.Services.CountAsync(item => item.IsActive, cancellationToken) <= 1)
            return Results.Conflict(new { error = "Keep at least one service active." });

        var now = DateTimeOffset.UtcNow;
        AddServiceAudit(db, principal, service, "service.deleted", JsonSerializer.Serialize(new { service.Name, service.Code, service.PricePerKg }), now);
        db.Services.Remove(service);
        await db.SaveChangesAsync(cancellationToken);
        return Results.NoContent();
    }

    private static Dictionary<string, string[]> ValidateService(ServiceWriteRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length is < 2 or > 100)
            errors["name"] = ["Enter a service name between 2 and 100 characters."];
        if (request.Description?.Length > 1000)
            errors["description"] = ["Description must be 1000 characters or fewer."];
        if (request.PricePerKg is null or < 0 or > 100000)
            errors["pricePerKg"] = ["Enter a price from 0 to 100000."];
        if (request.MinimumWeightKg is <= 0 or > 50)
            errors["minimumWeightKg"] = ["Minimum weight must be greater than 0 and no more than 50 kg."];
        if (request.TurnaroundHours is null or < 1 or > 720)
            errors["turnaroundHours"] = ["Enter a turnaround from 1 to 720 hours."];
        return errors;
    }

    private static string? DecodeServicePhoto(string? dataUrl, out byte[]? photoData, out string? contentType)
    {
        photoData = null;
        contentType = null;
        if (string.IsNullOrEmpty(dataUrl)) return null;

        var separator = dataUrl.IndexOf(',');
        if (separator < 0) return "Upload a PNG, JPG, or WebP image smaller than 5 MB.";
        var header = dataUrl[..separator];
        contentType = header switch
        {
            "data:image/jpeg;base64" => "image/jpeg",
            "data:image/png;base64" => "image/png",
            "data:image/webp;base64" => "image/webp",
            _ => null,
        };
        if (contentType is null) return "Upload a PNG, JPG, or WebP image smaller than 5 MB.";
        var maxEncodedLength = ((MaxServicePhotoBytes + 2) / 3) * 4;
        if (dataUrl.Length - separator - 1 > maxEncodedLength)
            return "Image must be 5 MB or less.";

        try
        {
            photoData = Convert.FromBase64String(dataUrl[(separator + 1)..]);
        }
        catch (FormatException)
        {
            return "The selected photo could not be read. Please choose it again.";
        }

        if (photoData.Length == 0 || photoData.Length > MaxServicePhotoBytes)
        {
            photoData = null;
            contentType = null;
            return "Choose an image from 1 byte to 5 MB.";
        }
        if (!MatchesImageType(photoData, contentType))
        {
            photoData = null;
            contentType = null;
            return "The selected file is not a valid PNG, JPG, or WebP image.";
        }
        return null;
    }

    private static bool MatchesImageType(byte[] photoData, string contentType) =>
        contentType switch
        {
            "image/jpeg" => photoData.Length >= 3 && photoData[0] == 0xff && photoData[1] == 0xd8 && photoData[2] == 0xff,
            "image/png" => photoData.Length >= 8
                && photoData[0] == 0x89 && photoData[1] == 0x50 && photoData[2] == 0x4e && photoData[3] == 0x47
                && photoData[4] == 0x0d && photoData[5] == 0x0a && photoData[6] == 0x1a && photoData[7] == 0x0a,
            "image/webp" => photoData.Length >= 12
                && photoData[0] == 'R' && photoData[1] == 'I' && photoData[2] == 'F' && photoData[3] == 'F'
                && photoData[8] == 'W' && photoData[9] == 'E' && photoData[10] == 'B' && photoData[11] == 'P',
            _ => false,
        };

    private static string ServicePhotoUrl(int serviceId, Guid? photoVersion) =>
        $"/api/services/{serviceId}/photo?v={photoVersion?.ToString("N") ?? "legacy"}";

    private static string? NormalizeDescription(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string MakeCode(string name)
    {
        var normalized = name.Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder();
        var separator = false;
        foreach (var character in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark) continue;
            if (char.IsLetterOrDigit(character))
            {
                if (separator && builder.Length > 0) builder.Append('-');
                builder.Append(char.ToLowerInvariant(character));
                separator = false;
            }
            else separator = true;
        }
        return builder.Length == 0 ? $"service-{Guid.NewGuid():N}"[..16] : builder.ToString()[..Math.Min(builder.Length, 64)];
    }

    private static ServiceItem ToItem(Service item) =>
        new(item.ServiceId, item.Code, item.Name, item.Description, item.PricePerKg, item.MinimumWeightKg, item.TurnaroundHours, item.IsActive,
            item.PhotoData is { Length: > 0 } ? ServicePhotoUrl(item.ServiceId, item.PhotoVersion) : null);

    private static void AddServiceAudit(LaundryGoDbContext db, ClaimsPrincipal principal, Service service, string action, string? before, DateTimeOffset now)
    {
        var actorValue = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        long? actor = long.TryParse(actorValue, out var userId) ? userId : null;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actor,
            ActionCode = action,
            EntityType = "Service",
            EntityId = service.ServiceId == 0 ? service.Code : service.ServiceId.ToString(CultureInfo.InvariantCulture),
            BeforeJson = before,
            AfterJson = JsonSerializer.Serialize(new { service.Code, service.Name, service.PricePerKg, service.MinimumWeightKg, service.TurnaroundHours, service.IsActive }),
            CreatedAt = now,
        });
    }

    private sealed record ServiceWriteRequest(
        string? Name,
        string? Description,
        decimal? PricePerKg,
        int? TurnaroundHours,
        string? PhotoDataUrl = null,
        bool RemovePhoto = false,
        decimal? MinimumWeightKg = null);
    private sealed record ServiceActiveRequest(bool IsActive);
    private sealed record ServiceItem(int Id, string Code, string Name, string? Description, decimal PricePerKg, decimal MinimumWeightKg, int TurnaroundHours, bool IsActive, string? PhotoUrl);
}
