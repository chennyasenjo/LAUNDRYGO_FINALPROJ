using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace LaundryGo.Api.Data;

public sealed class LaundryGoDbContextFactory : IDesignTimeDbContextFactory<LaundryGoDbContext>
{
    public LaundryGoDbContext CreateDbContext(string[] args)
    {
        var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
            ?? "Development";

        var configurationBuilder = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile($"appsettings.{environment}.json", optional: true);

        if (environment.Equals("Development", StringComparison.OrdinalIgnoreCase))
            configurationBuilder.AddUserSecrets<LaundryGoDbContextFactory>(optional: true);

        var configuration = configurationBuilder
            .AddEnvironmentVariables()
            .Build();

        var connectionString = configuration.GetConnectionString("LaundryGo")
            ?? throw new InvalidOperationException("Connection string 'LaundryGo' was not found.");

        var options = new DbContextOptionsBuilder<LaundryGoDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        return new LaundryGoDbContext(options);
    }
}
