using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace LaundryGo.Api.Data;

public sealed class LaundryGoDbContextFactory : IDesignTimeDbContextFactory<LaundryGoDbContext>
{
    public LaundryGoDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__LaundryGo")
            ?? "Server=(localdb)\\MSSQLLocalDB;Database=LaundryGoDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";

        var options = new DbContextOptionsBuilder<LaundryGoDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        return new LaundryGoDbContext(options);
    }
}
