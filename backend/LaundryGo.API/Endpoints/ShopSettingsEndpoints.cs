using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static partial class ShopSettingsEndpoints
{
    private const short SettingsRowId = 1;
    private const string SettingsEntityType = "ShopSettings";
    private const string SettingsEntityId = "1";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static IEndpointRouteBuilder MapShopSettingsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/shop-settings", GetPublicSettingsAsync)
            .AllowAnonymous()
            .WithTags("Shop Settings");

        var owner = endpoints.MapGroup("/api/admin/shop-settings")
            .WithTags("Shop Settings")
            .RequireAuthorization("Owner");
        owner.MapGet("", GetAdminSettingsAsync);
        owner.MapPut("", UpdateSettingsAsync);
        endpoints.MapGet("/api/staff/permissions", GetStaffPermissionsAsync)
            .WithTags("Staff Orders")
            .RequireAuthorization("Staff");
        return endpoints;
    }

    public static async Task<ShopSettingsDocument> ReadSettingsAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var stored = await db.ShopSettings.AsNoTracking()
            .SingleOrDefaultAsync(item => item.ShopSettingsId == SettingsRowId, cancellationToken);
        if (stored is null) return ShopSettingsDefaults.Create();

        var document = JsonSerializer.Deserialize<ShopSettingsDocument>(stored.SettingsJson, JsonOptions);
        return document ?? throw new InvalidOperationException("The saved shop settings document is empty.");
    }

    public static async Task<bool> IsStaffPermissionEnabledAsync(
        LaundryGoDbContext db,
        string permission,
        CancellationToken cancellationToken)
    {
        var settings = await ReadSettingsAsync(db, cancellationToken);
        return permission switch
        {
            "approveOrders" => settings.StaffPermissions.ApproveOrders,
            "confirmPayments" => settings.StaffPermissions.ConfirmPayments,
            "editServicePrices" => settings.StaffPermissions.EditServicePrices,
            "viewReports" => settings.StaffPermissions.ViewReports,
            _ => throw new ArgumentOutOfRangeException(nameof(permission), permission, "Unknown staff permission."),
        };
    }

    private static async Task<IResult> GetStaffPermissionsAsync(
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        if (principal.IsInRole("owner"))
            return Results.Ok(new StaffPermissionSettings());
        var settings = await ReadSettingsAsync(db, cancellationToken);
        return Results.Ok(settings.StaffPermissions);
    }

    private static async Task<IResult> GetPublicSettingsAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var settings = await ReadSettingsAsync(db, cancellationToken);
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow,
            TimeZoneInfo.FindSystemTimeZoneById("Asia/Manila")).DateTime);
        var promo = settings.Promotion.Enabled
            && settings.Promotion.StartsOn is { } startsOn
            && settings.Promotion.EndsOn is { } endsOn
            && startsOn <= today
            && endsOn >= today
                ? settings.Promotion
                : null;

        return Results.Ok(new PublicShopSettingsResponse(
            settings.BusinessName,
            settings.Phone,
            settings.Email,
            settings.Address,
            settings.Location,
            settings.LogoUrl,
            settings.CoverUrl,
            settings.GcashNumber,
            settings.GcashAccountName,
            settings.GcashQrImageUrl,
            settings.ShopNotice,
            settings.AcceptingBookings,
            settings.Schedule,
            settings.Closures,
            settings.Loyalty,
            settings.BookingRules,
            promo,
            SeasonalPromotionCatalog.GetVisible(today)));
    }

    private static async Task<IResult> GetAdminSettingsAsync(
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var settings = await ReadSettingsAsync(db, cancellationToken);
        var latestChange = await db.AuditLogs.AsNoTracking()
            .Where(item => item.EntityType == SettingsEntityType && item.EntityId == SettingsEntityId)
            .OrderByDescending(item => item.CreatedAt)
            .Select(item => new
            {
                ActorName = item.Actor == null ? null : item.Actor.FullName,
                item.CreatedAt,
            })
            .FirstOrDefaultAsync(cancellationToken);

        return Results.Ok(new AdminShopSettingsResponse(
            settings,
            latestChange?.ActorName,
            latestChange?.CreatedAt));
    }

    private static async Task<IResult> UpdateSettingsAsync(
        ShopSettingsDocument request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = Validate(request);
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (!long.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId))
            return Results.Unauthorized();

        var now = DateTimeOffset.UtcNow;
        var normalized = Normalize(request);
        await using var transaction = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable,
            cancellationToken);

        var stored = await db.ShopSettings
            .SingleOrDefaultAsync(item => item.ShopSettingsId == SettingsRowId, cancellationToken);
        var before = stored is null
            ? ShopSettingsDefaults.Create()
            : JsonSerializer.Deserialize<ShopSettingsDocument>(stored.SettingsJson, JsonOptions)
                ?? throw new InvalidOperationException("The saved shop settings document is empty.");
        if (JsonSerializer.Serialize(before, JsonOptions) == JsonSerializer.Serialize(normalized, JsonOptions))
        {
            await transaction.CommitAsync(cancellationToken);
            return Results.Ok(new AdminShopSettingsResponse(before, null, null));
        }

        var afterJson = JsonSerializer.Serialize(normalized, JsonOptions);
        if (stored is null)
        {
            db.ShopSettings.Add(new ShopSettings
            {
                SettingsJson = afterJson,
            });
        }
        else
        {
            stored.SettingsJson = afterJson;
        }

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = "shop_settings.updated",
            EntityType = SettingsEntityType,
            EntityId = SettingsEntityId,
            BeforeJson = JsonSerializer.Serialize(before, JsonOptions),
            AfterJson = afterJson,
            CreatedAt = now,
        });
        AddPermissionAudit(db, actorId, "approveOrders", before.StaffPermissions.ApproveOrders, normalized.StaffPermissions.ApproveOrders, now);
        AddPermissionAudit(db, actorId, "confirmPayments", before.StaffPermissions.ConfirmPayments, normalized.StaffPermissions.ConfirmPayments, now);
        AddPermissionAudit(db, actorId, "editServicePrices", before.StaffPermissions.EditServicePrices, normalized.StaffPermissions.EditServicePrices, now);
        AddPermissionAudit(db, actorId, "viewReports", before.StaffPermissions.ViewReports, normalized.StaffPermissions.ViewReports, now);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var actorName = await db.Users.AsNoTracking()
            .Where(user => user.UserId == actorId)
            .Select(user => user.FullName)
            .SingleOrDefaultAsync(cancellationToken);

        return Results.Ok(new AdminShopSettingsResponse(normalized, actorName, now));
    }

    private static Dictionary<string, string[]> Validate(ShopSettingsDocument settings)
    {
        var errors = new Dictionary<string, string[]>();
        void Add(string field, string message) => errors[field] = [message];

        if (string.IsNullOrWhiteSpace(settings.BusinessName) || settings.BusinessName.Trim().Length > 60)
            Add("businessName", "Enter a business name up to 60 characters.");
        if (string.IsNullOrWhiteSpace(settings.Phone) || !PhonePattern().IsMatch(NormalizePhone(settings.Phone)))
            Add("phone", "Enter a valid shop mobile number.");
        if (string.IsNullOrWhiteSpace(settings.Email)
            || !System.Net.Mail.MailAddress.TryCreate(settings.Email.Trim(), out var parsedEmail)
            || parsedEmail.Address != settings.Email.Trim())
            Add("email", "Enter a valid shop email.");
        if (!string.IsNullOrWhiteSpace(settings.Address) && settings.Address.Trim().Length > 500)
            Add("address", "Address must be 500 characters or fewer.");
        if (settings.ShopNotice?.Length > 160)
            Add("shopNotice", "Shop notice must be 160 characters or fewer.");
        if (settings.GcashNumber is { Length: > 0 } gcash && !PhonePattern().IsMatch(NormalizePhone(gcash)))
            Add("gcashNumber", "Enter a valid GCash number.");
        if (!string.IsNullOrWhiteSpace(settings.GcashNumber) && string.IsNullOrWhiteSpace(settings.GcashAccountName))
            Add("gcashAccountName", "Enter the GCash account name.");
        if (settings.GcashAccountName?.Length > 120)
            Add("gcashAccountName", "GCash account name must be 120 characters or fewer.");
        if (string.IsNullOrWhiteSpace(settings.GcashNumber) && !string.IsNullOrWhiteSpace(settings.GcashAccountName))
            Add("gcashNumber", "Enter a GCash number for this account name.");
        if (!string.IsNullOrWhiteSpace(settings.GcashQrImageUrl)
            && (settings.GcashQrImageUrl.Trim().Length > 2048
                || !IsValidGcashQrImageUrl(settings.GcashQrImageUrl.Trim())))
            Add("gcashQrImageUrl", "Enter an HTTP(S) image URL or a site-relative image path.");

        if (settings.BookingRules.OrdersPerDay is <= 0)
            Add("bookingRules.ordersPerDay", "Orders per day must be greater than 0.");
        if (settings.BookingRules.MaximumWeightKg is null or <= 0 or > 50)
            Add("bookingRules.maximumWeightKg", "Maximum weight must be greater than 0 and no more than 50 kg.");
        if (settings.BookingRules.MinimumOrderKg is null or < 0.5m)
            Add("bookingRules.minimumOrderKg", "Minimum order must be at least 0.5 kg.");
        if (settings.BookingRules.MinimumOrderKg is { } minimum
            && settings.BookingRules.MaximumWeightKg is { } maximum
            && minimum > maximum)
            Add("bookingRules.maximumWeightKg", "Maximum weight must not be less than the minimum order.");
        if (settings.Loyalty.Enabled && (settings.Loyalty.OrdersNeeded is null or <= 0))
            Add("loyalty.ordersNeeded", "Orders needed must be greater than 0.");
        if (settings.Loyalty.Enabled && string.IsNullOrWhiteSpace(settings.Loyalty.Reward))
            Add("loyalty.reward", "Enter the loyalty reward.");
        if (settings.Promotion.Enabled)
        {
            if (string.IsNullOrWhiteSpace(settings.Promotion.Title))
                Add("promotion.title", "Enter a promotion title.");
            if (settings.Promotion.DiscountPercent is null or <= 0 or > 100)
                Add("promotion.discountPercent", "Discount must be greater than 0 and no more than 100%.");
            if (settings.Promotion.StartsOn is null || settings.Promotion.EndsOn is null)
                Add("promotion.startsOn", "Enter the promotion start and end dates.");
            else if (settings.Promotion.EndsOn < settings.Promotion.StartsOn)
                Add("promotion.endsOn", "Promotion end date must be on or after the start date.");
        }

        var days = new HashSet<DayOfWeek>();
        foreach (var day in settings.Schedule)
        {
            if (!Enum.TryParse<DayOfWeek>(day.Day, true, out var dayOfWeek) || !days.Add(dayOfWeek))
            {
                Add("schedule", "Use each weekday once.");
                break;
            }
            if (day.IsClosed) continue;
            if (!TimePattern().IsMatch(day.OpensAt ?? "")
                || !TimePattern().IsMatch(day.ClosesAt ?? "")
                || string.CompareOrdinal(day.ClosesAt, day.OpensAt) <= 0)
            {
                Add("schedule", "Each open day must close after it opens.");
                break;
            }
        }
        if (settings.Schedule.Count > 7)
            Add("schedule", "Schedule can include no more than seven days.");
        if (days.Count != 7)
            Add("schedule", "Schedule must include each weekday exactly once.");
        if (settings.Closures.Count > 365)
            Add("closures", "Add no more than 365 planned closures.");
        if (settings.Closures.Any(closure => closure.Label?.Length > 100)
            || settings.Closures.Select(closure => closure.Date).Distinct().Count() != settings.Closures.Count)
            Add("closures", "Closure dates must be unique and labels must be 100 characters or fewer.");
        if (settings.Promotion.Description?.Length > 160)
            Add("promotion.description", "Promotion description must be 160 characters or fewer.");

        if (settings.BookingRules.SameDayCutoff is { Length: > 0 } cutoff && !TimePattern().IsMatch(cutoff))
            Add("bookingRules.sameDayCutoff", "Enter a valid same-day cutoff time.");

        return errors;
    }

    private static void AddPermissionAudit(
        LaundryGoDbContext db,
        long actorId,
        string permission,
        bool before,
        bool after,
        DateTimeOffset now)
    {
        if (before == after) return;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = "staff_permission.changed",
            EntityType = "StaffPermission",
            EntityId = permission,
            BeforeJson = JsonSerializer.Serialize(new { enabled = before }),
            AfterJson = JsonSerializer.Serialize(new { enabled = after }),
            CreatedAt = now,
        });
    }

    private static ShopSettingsDocument Normalize(ShopSettingsDocument settings) => settings with
    {
        BusinessName = settings.BusinessName?.Trim(),
        Phone = NormalizePhone(settings.Phone ?? ""),
        Email = settings.Email?.Trim().ToLowerInvariant(),
        Address = settings.Address?.Trim(),
        Location = settings.Location?.Trim(),
        LogoUrl = settings.LogoUrl?.Trim(),
        CoverUrl = settings.CoverUrl?.Trim(),
        GcashNumber = string.IsNullOrWhiteSpace(settings.GcashNumber) ? null : NormalizePhone(settings.GcashNumber),
        GcashAccountName = string.IsNullOrWhiteSpace(settings.GcashAccountName) ? null : settings.GcashAccountName.Trim(),
        GcashQrImageUrl = string.IsNullOrWhiteSpace(settings.GcashQrImageUrl) ? null : settings.GcashQrImageUrl.Trim(),
        ShopNotice = settings.ShopNotice?.Trim(),
        Schedule = settings.Schedule.Select(day => day with
        {
            Day = day.Day.Trim(),
            OpensAt = day.IsClosed ? null : day.OpensAt?.Trim(),
            ClosesAt = day.IsClosed ? null : day.ClosesAt?.Trim(),
        }).ToArray(),
        Closures = settings.Closures.OrderBy(closure => closure.Date).ToArray(),
        Loyalty = settings.Loyalty with { Reward = settings.Loyalty.Reward?.Trim() },
        Promotion = settings.Promotion with
        {
            Title = settings.Promotion.Title?.Trim(),
            Description = settings.Promotion.Description?.Trim(),
        },
        BookingRules = settings.BookingRules with { SameDayCutoff = settings.BookingRules.SameDayCutoff?.Trim() },
    };

    private static bool IsValidGcashQrImageUrl(string value)
    {
        if (value.StartsWith("/", StringComparison.Ordinal))
            return !value.StartsWith("//", StringComparison.Ordinal);
        if (Uri.TryCreate(value, UriKind.Absolute, out var uri))
            return uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps;
        return false;
    }

    private static string NormalizePhone(string phone) =>
        PhoneSeparators().Replace(phone.Trim(), "") is { } normalized && normalized.StartsWith("+63", StringComparison.Ordinal)
            ? "0" + normalized[3..]
            : PhoneSeparators().Replace(phone.Trim(), "");

    [GeneratedRegex(@"^(?:09\d{9}|\+639\d{9})$")]
    private static partial Regex PhonePattern();

    [GeneratedRegex(@"^(?:[01]\d|2[0-3]):[0-5]\d$")]
    private static partial Regex TimePattern();

    [GeneratedRegex(@"[\s()\-]")]
    private static partial Regex PhoneSeparators();
}

public static class ShopSettingsDefaults
{
    public static ShopSettingsDocument Create() => new()
    {
        BusinessName = "LaundryGo Laundry Shop",
        Phone = "09171234567",
        Email = "owner@laundrygo.com",
        Address = "Cebu City, Philippines",
        Location = "Cebu City, Philippines",
        ShopNotice = "LaundryGo is drop-off only.",
        Schedule =
        [
            new("Sunday", true, null, null),
            new("Monday", false, "08:00", "19:00"),
            new("Tuesday", false, "08:00", "19:00"),
            new("Wednesday", false, "08:00", "19:00"),
            new("Thursday", false, "08:00", "19:00"),
            new("Friday", false, "08:00", "19:00"),
            new("Saturday", false, "08:00", "19:00"),
        ],
        Loyalty = new LoyaltySettings(true, 10, "Free 1 kg wash"),
        Promotion = new PromotionSettings(
            true,
            "Weekly Wash Deal",
            "Get 10% OFF on Wash-Dry-Fold services",
            10,
            new DateOnly(2026, 11, 30),
            new DateOnly(2026, 12, 31)),
        BookingRules = new BookingRulesSettings(
            MaximumWeightKg: 50,
            MinimumOrderKg: 0.5m),
    };
}
