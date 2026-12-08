using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.Api.Migrations
{
    /// <inheritdoc />
    public partial class CatalogUnitsAndServiceMinimumWeights : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "MinimumWeightKg",
                table: "Services",
                type: "decimal(8,3)",
                precision: 8,
                scale: 3,
                nullable: false,
                defaultValue: 0.5m);

            migrationBuilder.AddColumn<string>(
                name: "Unit",
                table: "AddOns",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "load");

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 1,
                column: "Unit",
                value: "load");

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 2,
                column: "Unit",
                value: "load");

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 3,
                column: "Unit",
                value: "load");

            migrationBuilder.UpdateData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 1,
                column: "MinimumWeightKg",
                value: 0.5m);

            migrationBuilder.UpdateData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 2,
                column: "MinimumWeightKg",
                value: 0.5m);

            migrationBuilder.UpdateData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 3,
                column: "MinimumWeightKg",
                value: 0.5m);

            migrationBuilder.UpdateData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 4,
                column: "MinimumWeightKg",
                value: 0.5m);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Services_MinimumWeightKg",
                table: "Services",
                sql: "[MinimumWeightKg] > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Services_MinimumWeightKg",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "MinimumWeightKg",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "Unit",
                table: "AddOns");
        }
    }
}
