using LaundryGo.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Data;

public static class CatalogSeeder
{
    private static readonly ServiceSeed[] Services =
    [
        new("wash-dry-fold", "Wash, Dry & Fold", "Everyday clothes washed, dried, and neatly folded.", 30m, 3m, 24,
            "Everyday clothes washed, dried, and neatly folded."),
        new("heavy-laundry", "Heavy Laundry", "Bedsheets, towels, tablecloths, and heavier household fabrics.", 40m, 3m, 48,
            "For bedsheets, towels, tablecloths, and other heavier household laundry."),
        new("wash-dry-press", "Wash, Dry & Press", "Clothes washed, dried, and pressed for a ready-to-wear finish.", 50m, 3m, 48,
            "Clothes washed, dried, and pressed for a ready-to-wear finish."),
        new("press-ironing-only", "Press / Ironing Only", "Steam pressing and neat hanging or folding for already-washed garments.", 45m, 2m, 24),
        new("delicates-handwash", "Delicates & Handwash", "Gentle handwash cycle and air-drying for silk, lace, and sensitive fabrics.", 55m, 2m, 48),
        new("comforter-curtains", "Comforters & Curtains", "Deep wash and gentle drying for bulky bedding, duvets, and curtains.", 70m, 2m, 72,
            "Special care for bulky bedding and curtains."),
    ];

    private static readonly AddOnSeed[] AddOns =
    [
        new("rinse", "Extra Rinse", "Thorough second rinse for sensitive skin or heavy detergent loads.", 10m, "load",
            "Extra rinse", "A thorough second rinse for sensitive skin or heavy loads."),
        new("downy", "Fabric Conditioner / Downy", "Softens fabrics and leaves a fresh, lasting scent.", 15m, "load",
            "Fabric conditioner / Downy", "Softens fabrics and leaves a fresh, lasting scent."),
        new("stain", "Stain Treatment", "Targeted pre-wash treatment for collar grime, food, and tough stains.", 20m, "load",
            "Stain treatment", "Targeted pre-wash treatment for tough stains."),
        new("antibacterial-color-safe-bleach", "Antibacterial / Color-Safe Bleach", "Sanitizing and brightening additive safe for colored and white fabrics.", 15m, "load"),
        new("hangers-set-of-5", "Hangers (Set of 5)", "Plastic hangers for pressed shirts, uniforms, and dresses.", 25m, "set"),
        new("express-same-day-rush", "Express Same-Day Rush", "Priority wash, dry, and fold completed within 4–6 hours.", 50m, "order"),
    ];

    public static async Task SeedAsync(LaundryGoDbContext db, CancellationToken cancellationToken = default)
    {
        var services = await db.Services.ToListAsync(cancellationToken);
        var addOns = await db.AddOns.ToListAsync(cancellationToken);
        var serviceMinimumOverrides = (await db.AuditLogs.AsNoTracking()
            .Where(item => item.EntityType == "Service"
                && item.AfterJson != null
                && item.AfterJson.Contains("\"MinimumWeightKg\""))
            .Select(item => item.EntityId)
            .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var addOnUnitOverrides = (await db.AuditLogs.AsNoTracking()
            .Where(item => item.EntityType == "AddOn"
                && item.AfterJson != null
                && item.AfterJson.Contains("\"Unit\""))
            .Select(item => item.EntityId)
            .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var addOnPriceOverrides = (await db.AuditLogs.AsNoTracking()
            .Where(item => item.EntityType == "AddOn"
                && item.AfterJson != null
                && item.AfterJson.Contains("\"PricePerLoad\""))
            .Select(item => item.EntityId)
            .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var now = DateTimeOffset.UtcNow;

        foreach (var seed in Services)
        {
            var service = services.FirstOrDefault(item =>
                string.Equals(item.Name, seed.Name, StringComparison.OrdinalIgnoreCase));
            if (service is null)
            {
                service = new Service
                {
                    Code = await UniqueServiceCodeAsync(db, seed.Code, cancellationToken),
                    Name = seed.Name,
                    Description = seed.Description,
                    PricePerKg = seed.PricePerKg,
                    MinimumWeightKg = seed.MinimumWeightKg,
                    TurnaroundHours = seed.TurnaroundHours,
                    IsActive = true,
                    CreatedAt = now,
                    UpdatedAt = now,
                };
                db.Services.Add(service);
                services.Add(service);
                continue;
            }

            var changed = false;
            var isUnmodifiedSeed = service.Code == seed.Code && service.UpdatedAt == DateTimeOffset.MinValue;
            if (isUnmodifiedSeed)
            {
                changed |= SetIfDifferent(service.Name, seed.Name, value => service.Name = value);
                changed |= SetIfDifferent(service.Description, seed.Description, value => service.Description = value);
                changed |= SetIfDifferent(service.PricePerKg, seed.PricePerKg, value => service.PricePerKg = value);
                changed |= SetIfDifferent(service.MinimumWeightKg, seed.MinimumWeightKg, value => service.MinimumWeightKg = value);
                changed |= SetIfDifferent(service.IsActive, true, value => service.IsActive = value);
            }
            else
            {
                var serviceKeys = new[] { service.ServiceId.ToString(), service.Code };
                if (service.MinimumWeightKg == 0.5m
                    && !serviceKeys.Any(serviceMinimumOverrides.Contains))
                    changed |= SetIfDifferent(service.MinimumWeightKg, seed.MinimumWeightKg, value => service.MinimumWeightKg = value);
                if (seed.LegacyDescription is not null && service.Description == seed.LegacyDescription)
                    changed |= SetIfDifferent(service.Description, seed.Description, value => service.Description = value);
            }

            if (changed) service.UpdatedAt = now;
        }

        foreach (var seed in AddOns)
        {
            var addOn = addOns.FirstOrDefault(item =>
                string.Equals(item.Name, seed.Name, StringComparison.OrdinalIgnoreCase)
                || string.Equals(item.Name, seed.LegacyName, StringComparison.OrdinalIgnoreCase));
            if (addOn is null)
            {
                addOn = new AddOn
                {
                    Code = await UniqueAddOnCodeAsync(db, seed.Code, cancellationToken),
                    Name = seed.Name,
                    Description = seed.Description,
                    PricePerLoad = seed.Price,
                    Unit = seed.Unit,
                    IsActive = true,
                };
                db.AddOns.Add(addOn);
                addOns.Add(addOn);
                continue;
            }

            if (seed.LegacyName is not null
                && string.Equals(addOn.Name, seed.LegacyName, StringComparison.OrdinalIgnoreCase))
                addOn.Name = seed.Name;
            if (seed.LegacyDescription is not null && addOn.Description == seed.LegacyDescription)
                addOn.Description = seed.Description;
            var addOnKeys = new[] { addOn.AddOnId.ToString(), addOn.Code };
            if (addOn.PricePerLoad == seed.LegacyPrice
                && !addOnKeys.Any(addOnPriceOverrides.Contains))
                addOn.PricePerLoad = seed.Price;
            if (addOn.Unit == "load" && !addOnKeys.Any(addOnUnitOverrides.Contains))
                addOn.Unit = seed.Unit;
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task<string> UniqueServiceCodeAsync(
        LaundryGoDbContext db,
        string code,
        CancellationToken cancellationToken)
    {
        var candidate = code;
        for (var suffix = 2; await db.Services.AnyAsync(item => item.Code == candidate, cancellationToken); suffix++)
            candidate = $"{code}-{suffix}";
        return candidate;
    }

    private static async Task<string> UniqueAddOnCodeAsync(
        LaundryGoDbContext db,
        string code,
        CancellationToken cancellationToken)
    {
        var candidate = code;
        for (var suffix = 2; await db.AddOns.AnyAsync(item => item.Code == candidate, cancellationToken); suffix++)
            candidate = $"{code}-{suffix}";
        return candidate;
    }

    private static bool SetIfDifferent<T>(T current, T updated, Action<T> assign)
    {
        if (EqualityComparer<T>.Default.Equals(current, updated)) return false;
        assign(updated);
        return true;
    }

    private sealed record ServiceSeed(
        string Code,
        string Name,
        string Description,
        decimal PricePerKg,
        decimal MinimumWeightKg,
        int TurnaroundHours,
        string? LegacyDescription = null);

    private sealed record AddOnSeed(
        string Code,
        string Name,
        string Description,
        decimal Price,
        string Unit,
        string? LegacyName = null,
        string? LegacyDescription = null,
        decimal LegacyPrice = 0m);
}
