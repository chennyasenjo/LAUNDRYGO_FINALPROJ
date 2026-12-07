using System.Security.Claims;
using System.Text;
using System.Text.Json;
using LaundryGo.Api.Contracts;
using LaundryGo.Api.Data;
using LaundryGo.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Endpoints;

public static class AddOnEndpoints
{
    public static IEndpointRouteBuilder MapAddOnEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/staff/add-ons", GetStaffAddOnsAsync)
            .RequireAuthorization("Staff")
            .WithTags("Staff Catalog");

        var owner = endpoints.MapGroup("/api/owner/add-ons")
            .WithTags("Owner Add-on Management")
            .RequireAuthorization("Owner");
        owner.MapGet("", GetOwnerAddOnsAsync);
        owner.MapPost("", CreateAddOnAsync);
        owner.MapPut("/{addOnId:int}", UpdateAddOnAsync);
        owner.MapPatch("/{addOnId:int}", UpdateAddOnAsync);
        owner.MapPatch("/{addOnId:int}/active", SetAddOnActiveAsync);
        owner.MapDelete("/{addOnId:int}", DeleteAddOnAsync);
        return endpoints;
    }

    private static async Task<IResult> GetStaffAddOnsAsync(
        LaundryGoDbContext db,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        httpContext.Response.Headers.CacheControl = "no-store";
        var addOns = await db.AddOns.AsNoTracking()
            .OrderBy(item => item.AddOnId)
            .Select(item => new AddOnCatalogResponse(
                item.AddOnId,
                item.Code,
                item.Name,
                item.PricePerLoad,
                item.Description,
                item.IsActive,
                item.Unit))
            .ToListAsync(cancellationToken);
        return Results.Ok(addOns);
    }

    private static async Task<IResult> GetOwnerAddOnsAsync(
        LaundryGoDbContext db,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        httpContext.Response.Headers.CacheControl = "no-store";
        var addOns = await db.AddOns.AsNoTracking()
            .OrderBy(item => item.Name)
            .Select(item => new AddOnManagementResponse(
                item.AddOnId,
                item.Code,
                item.Name,
                item.Description,
                item.PricePerLoad,
                item.IsActive,
                item.Unit))
            .ToListAsync(cancellationToken);
        return Results.Ok(addOns);
    }

    private static async Task<IResult> CreateAddOnAsync(
        AddOnWriteRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = Validate(request);
        if (errors.Count != 0) return Results.ValidationProblem(errors);

        var name = request.Name!.Trim();
        if (await db.AddOns.AnyAsync(item => item.Name == name, cancellationToken))
            return Results.Conflict(new { error = "An add-on with that name already exists." });

        var codeBase = MakeCode(name);
        var code = codeBase;
        for (var suffix = 2; await db.AddOns.AnyAsync(item => item.Code == code, cancellationToken); suffix++)
        {
            var suffixText = $"-{suffix}";
            code = $"{codeBase[..Math.Min(codeBase.Length, 64 - suffixText.Length)]}{suffixText}";
        }

        var addOn = new AddOn
        {
            Code = code,
            Name = name,
            Description = NormalizeDescription(request.Description),
            PricePerLoad = request.PricePerLoad!.Value,
            Unit = NormalizeUnit(request.Unit),
            IsActive = request.IsActive ?? true,
        };
        db.AddOns.Add(addOn);
        AddAudit(db, principal, addOn, "addon.created", null);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception))
        {
            return Results.Conflict(new { error = "An add-on with that name or code already exists. Refresh and try again." });
        }

        return Results.Created($"/api/owner/add-ons/{addOn.AddOnId}", ToItem(addOn));
    }

    private static async Task<IResult> UpdateAddOnAsync(
        int addOnId,
        AddOnWriteRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = Validate(request);
        if (errors.Count != 0) return Results.ValidationProblem(errors);

        var addOn = await db.AddOns.SingleOrDefaultAsync(item => item.AddOnId == addOnId, cancellationToken);
        if (addOn is null) return Results.NotFound(new { error = "Add-on not found." });

        var name = request.Name!.Trim();
        if (await db.AddOns.AnyAsync(item => item.AddOnId != addOnId && item.Name == name, cancellationToken))
            return Results.Conflict(new { error = "An add-on with that name already exists." });

        var before = JsonSerializer.Serialize(new
        {
            addOn.Name,
            addOn.Description,
            addOn.PricePerLoad,
            addOn.Unit,
            addOn.IsActive,
        });
        addOn.Name = name;
        addOn.Description = NormalizeDescription(request.Description);
        addOn.PricePerLoad = request.PricePerLoad!.Value;
        if (request.Unit is not null) addOn.Unit = NormalizeUnit(request.Unit);
        if (request.IsActive.HasValue) addOn.IsActive = request.IsActive.Value;
        AddAudit(db, principal, addOn, "addon.updated", before);
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToItem(addOn));
    }

    private static async Task<IResult> SetAddOnActiveAsync(
        int addOnId,
        AddOnActiveRequest request,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var addOn = await db.AddOns.SingleOrDefaultAsync(item => item.AddOnId == addOnId, cancellationToken);
        if (addOn is null) return Results.NotFound(new { error = "Add-on not found." });
        if (addOn.IsActive == request.IsActive) return Results.Ok(ToItem(addOn));

        var before = addOn.IsActive;
        addOn.IsActive = request.IsActive;
        AddAudit(
            db,
            principal,
            addOn,
            request.IsActive ? "addon.activated" : "addon.deactivated",
            JsonSerializer.Serialize(new { isActive = before }));
        await db.SaveChangesAsync(cancellationToken);
        return Results.Ok(ToItem(addOn));
    }

    private static async Task<IResult> DeleteAddOnAsync(
        int addOnId,
        ClaimsPrincipal principal,
        LaundryGoDbContext db,
        CancellationToken cancellationToken)
    {
        var addOn = await db.AddOns.SingleOrDefaultAsync(item => item.AddOnId == addOnId, cancellationToken);
        if (addOn is null) return Results.NotFound(new { error = "Add-on not found." });
        if (await db.OrderAddOns.AnyAsync(item => item.AddOnId == addOnId, cancellationToken))
            return Results.Conflict(new { error = "This add-on is used by existing orders. Deactivate it instead to preserve order history." });

        var before = JsonSerializer.Serialize(new
        {
            addOn.Code,
            addOn.Name,
            addOn.Description,
            addOn.PricePerLoad,
            addOn.Unit,
            addOn.IsActive,
        });
        AddAudit(db, principal, addOn, "addon.deleted", before);
        db.AddOns.Remove(addOn);
        await db.SaveChangesAsync(cancellationToken);
        return Results.NoContent();
    }

    private static Dictionary<string, string[]> Validate(AddOnWriteRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length is < 2 or > 100)
            errors["name"] = ["Enter an add-on name between 2 and 100 characters."];
        if (request.Description?.Length > 500)
            errors["description"] = ["Description must be 500 characters or fewer."];
        if (request.PricePerLoad is null or < 0 or > 100000)
            errors["pricePerLoad"] = ["Enter a price from 0 to 100000."];
        if (request.Unit is not null
            && request.Unit.Trim().ToLowerInvariant() is not ("load" or "set" or "order"))
            errors["unit"] = ["Choose a unit of load, set, or order."];
        return errors;
    }

    private static string? NormalizeDescription(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string NormalizeUnit(string? value) =>
        string.IsNullOrWhiteSpace(value) ? "load" : value.Trim().ToLowerInvariant();

    private static string MakeCode(string name)
    {
        var builder = new StringBuilder();
        var separator = false;
        foreach (var character in name.Trim().ToLowerInvariant())
        {
            if (char.IsLetterOrDigit(character))
            {
                if (separator && builder.Length > 0) builder.Append('-');
                builder.Append(character);
                separator = false;
            }
            else
            {
                separator = true;
            }
        }

        var code = builder.ToString().Trim('-');
        return code.Length == 0 ? $"addon-{Guid.NewGuid():N}"[..16] : code[..Math.Min(code.Length, 64)];
    }

    private static AddOnManagementResponse ToItem(AddOn item) =>
        new(item.AddOnId, item.Code, item.Name, item.Description, item.PricePerLoad, item.IsActive, item.Unit);

    private static void AddAudit(
        LaundryGoDbContext db,
        ClaimsPrincipal principal,
        AddOn addOn,
        string action,
        string? before)
    {
        var actorValue = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        long? actorId = long.TryParse(actorValue, out var userId) ? userId : null;
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorId,
            ActionCode = action,
            EntityType = "AddOn",
            EntityId = addOn.AddOnId == 0 ? addOn.Code : addOn.AddOnId.ToString(),
            BeforeJson = before,
            AfterJson = JsonSerializer.Serialize(new
            {
                addOn.Code,
                addOn.Name,
                addOn.Description,
                addOn.PricePerLoad,
                addOn.Unit,
                addOn.IsActive,
            }),
            CreatedAt = DateTimeOffset.UtcNow,
        });
    }

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.GetBaseException() is SqlException { Number: 2601 or 2627 };

    private sealed record AddOnWriteRequest(
        string? Name,
        string? Description,
        decimal? PricePerLoad,
        bool? IsActive,
        string? Unit = null);

    private sealed record AddOnActiveRequest(bool IsActive);

    private sealed record AddOnManagementResponse(
        int Id,
        string Code,
        string Name,
        string? Description,
        decimal PricePerLoad,
        bool IsActive,
        string Unit);
}
