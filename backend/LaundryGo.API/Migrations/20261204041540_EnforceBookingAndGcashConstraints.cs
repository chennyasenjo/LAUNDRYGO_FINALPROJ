using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.API.Migrations
{
    /// <inheritdoc />
    public partial class EnforceBookingAndGcashConstraints : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (
                    SELECT UPPER([Reference])
                    FROM [Payments]
                    WHERE [Status] = N'confirmed'
                      AND [Method] = N'GCash'
                      AND [Reference] IS NOT NULL
                    GROUP BY UPPER([Reference])
                    HAVING COUNT_BIG(*) > 1
                )
                BEGIN
                    ;THROW 51002, N'Confirmed GCash payments contain duplicate reference numbers. Resolve them before applying this migration.', 1;
                END;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Payments_ConfirmedGcashReference",
                table: "Payments",
                column: "Reference",
                unique: true,
                filter: "[Status] = 'confirmed' AND [Method] = 'GCash' AND [Reference] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_RequestedAt",
                table: "Orders",
                column: "RequestedAt",
                filter: "[RequestedAt] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Payments_ConfirmedGcashReference",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Orders_RequestedAt",
                table: "Orders");
        }
    }
}
