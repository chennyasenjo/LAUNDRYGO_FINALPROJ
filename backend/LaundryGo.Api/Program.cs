using LaundryGo.Api.Data;
using LaundryGo.Api.Endpoints;
using LaundryGo.Api.Models;
using LaundryGo.Api.Services;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var frontendOrigins = builder.Configuration.GetSection("Frontend:Origins")
    .Get<string[]>()?
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Select(origin => origin.Trim().TrimEnd('/'))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray() ?? [];

// Avoid Windows Event Log provider failures under non-elevated/dev processes;
// console logging keeps database and request diagnostics available in the terminal.
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

if (frontendOrigins.Length > 0)
{
    builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
        policy
            .WithOrigins(frontendOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()));
}

if (OperatingSystem.IsWindows())
{
    var dataProtectionKeysPath = Path.Combine(builder.Environment.ContentRootPath, "App_Data", "DataProtectionKeys");
    Directory.CreateDirectory(dataProtectionKeysPath);
    builder.Services.AddDataProtection()
        .PersistKeysToFileSystem(new DirectoryInfo(dataProtectionKeysPath))
        .ProtectKeysWithDpapi();
}

var connectionString = builder.Configuration.GetConnectionString("LaundryGo");
if (string.IsNullOrWhiteSpace(connectionString) && builder.Environment.IsDevelopment())
{
    // Local-only fallback so a fresh checkout can run migrations without committing credentials.
    connectionString = "Server=(localdb)\\MSSQLLocalDB;Database=LaundryGoDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";
}

if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Connection string 'LaundryGo' must be configured outside Development.");
}

builder.Services.AddDbContext<LaundryGoDbContext>(options =>
    options.UseSqlServer(connectionString));
builder.Services.AddScoped<IPasswordHasher<User>, BcryptCompatiblePasswordHasher>();
builder.Services.AddHttpClient();
builder.Services.AddHttpClient("customer-assistant", client =>
{
    client.Timeout = TimeSpan.FromSeconds(25);
});
builder.Services.AddHttpClient("customer-alerts", client =>
{
    client.Timeout = TimeSpan.FromSeconds(10);
});
var emailSettingsSection = builder.Configuration.GetSection("EmailSettings");
var legacyEmailSection = builder.Configuration.GetSection("Email");
builder.Services.Configure<EmailSettings>(emailSettingsSection);
builder.Services.PostConfigure<EmailSettings>(settings =>
{
    // Keep the older Email:* user-secrets names working while the app uses EmailSettings:*.
    if (string.IsNullOrWhiteSpace(emailSettingsSection["SmtpServer"]))
        settings.SmtpServer = legacyEmailSection["SmtpHost"] ?? settings.SmtpServer;

    if (string.IsNullOrWhiteSpace(emailSettingsSection["SenderEmail"]))
    {
        var legacySender = legacyEmailSection["FromAddress"];
        if (string.IsNullOrWhiteSpace(legacySender))
            legacySender = legacyEmailSection["SmtpUsername"];
        if (!string.IsNullOrWhiteSpace(legacySender))
            settings.SenderEmail = legacySender;
    }

    if (string.IsNullOrWhiteSpace(emailSettingsSection["AppPassword"]))
        settings.AppPassword = legacyEmailSection["SmtpPassword"] ?? settings.AppPassword;

    if (!int.TryParse(emailSettingsSection["Port"], out _)
        && int.TryParse(legacyEmailSection["SmtpPort"], out var legacyPort))
        settings.Port = legacyPort;
});
builder.Services.AddScoped<IPasswordResetDelivery, PasswordResetDelivery>();
builder.Services.AddSingleton<GcashReceiptDownloadTokenService>();
builder.Services.AddScoped<IEmailReceiptService, GmailReceiptService>();
builder.Services.AddScoped<ICustomerAlertService, CustomerAlertService>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("password-reset", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
    options.AddPolicy("customer-assistant", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 12,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
});
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "LaundryGo.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.IsEssential = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromHours(12);
        options.SlidingExpiration = true;
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
        options.Events.OnValidatePrincipal = async context =>
        {
            var principal = context.Principal;
            var idValue = principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var stampValue = principal?.FindFirstValue("security_stamp");
            if (!long.TryParse(idValue, out var userId) || !Guid.TryParse(stampValue, out var securityStamp))
            {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                return;
            }

            var db = context.HttpContext.RequestServices.GetRequiredService<LaundryGoDbContext>();
            var valid = await db.Users.AsNoTracking().AnyAsync(user =>
                user.UserId == userId && user.IsActive && user.SecurityStamp == securityStamp,
                context.HttpContext.RequestAborted);
            if (!valid)
            {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            }
        };
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Staff", policy => policy.RequireRole("staff", "owner"));
    options.AddPolicy("Owner", policy => policy.RequireRole("owner"));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<LaundryGoDbContext>();
    await db.Database.MigrateAsync();
    await CatalogSeeder.SeedAsync(db);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger(options => options.SerializeAsV2 = true);
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseRouting();
if (frontendOrigins.Length > 0)
{
    app.UseCors();
}
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", async (LaundryGoDbContext db, CancellationToken cancellationToken) =>
{
    var canConnect = await db.Database.CanConnectAsync(cancellationToken);
    return canConnect
        ? Results.Ok(new { status = "ok", database = "ok" })
        : Results.Problem(
            title: "Database unavailable",
            detail: "The SQL Server database is not reachable.",
            statusCode: StatusCodes.Status503ServiceUnavailable);
})
    .WithName("HealthCheck")
    .WithOpenApi();

app.MapAuthEndpoints();
app.MapAddOnEndpoints();
app.MapOrderEndpoints();
app.MapStaffOrderEndpoints();
app.MapAccountProvisioningEndpoints();
app.MapOwnerDataEndpoints();
app.MapShopSettingsEndpoints();
app.MapNotificationEndpoints();
app.MapCustomerAssistantEndpoints();

app.Run();
