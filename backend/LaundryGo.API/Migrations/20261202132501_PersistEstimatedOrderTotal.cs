using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.Api.Migrations
{
    /// <inheritdoc />
    public partial class PersistEstimatedOrderTotal : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "EstimatedTotal",
                table: "Orders",
                type: "decimal(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.Sql("""
                UPDATE [Orders]
                SET [EstimatedTotal] = ROUND(
                    [PricePerKgSnapshot] * [EstimatedWeightKg]
                    + COALESCE((
                        SELECT SUM([PriceSnapshot])
                        FROM [OrderAddOns]
                        WHERE [OrderAddOns].[OrderId] = [Orders].[OrderId]
                    ), 0),
                    2
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EstimatedTotal",
                table: "Orders");
        }
    }
}
