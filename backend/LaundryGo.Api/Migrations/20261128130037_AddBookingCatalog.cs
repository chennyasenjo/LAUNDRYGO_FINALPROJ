using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace LaundryGo.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddBookingCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Code",
                table: "Services",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "BagsCount",
                table: "Orders",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PreferredPaymentMethod",
                table: "Orders",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "AddOns",
                columns: table => new
                {
                    AddOnId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Code = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PricePerLoad = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AddOns", x => x.AddOnId);
                    table.CheckConstraint("CK_AddOns_PricePerLoad", "[PricePerLoad] >= 0");
                });

            migrationBuilder.CreateTable(
                name: "OrderAddOns",
                columns: table => new
                {
                    OrderId = table.Column<long>(type: "bigint", nullable: false),
                    AddOnId = table.Column<int>(type: "int", nullable: false),
                    NameSnapshot = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PriceSnapshot = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderAddOns", x => new { x.OrderId, x.AddOnId });
                    table.CheckConstraint("CK_OrderAddOns_PriceSnapshot", "[PriceSnapshot] >= 0");
                    table.ForeignKey(
                        name: "FK_OrderAddOns_AddOns_AddOnId",
                        column: x => x.AddOnId,
                        principalTable: "AddOns",
                        principalColumn: "AddOnId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderAddOns_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "OrderId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "AddOns",
                columns: new[] { "AddOnId", "Code", "IsActive", "Name", "PricePerLoad" },
                values: new object[,]
                {
                    { 1, "downy", true, "Fabric conditioner / Downy", 15m },
                    { 2, "rinse", true, "Extra rinse", 10m },
                    { 3, "stain", true, "Stain treatment", 20m }
                });

            migrationBuilder.InsertData(
                table: "Services",
                columns: new[] { "ServiceId", "Code", "CreatedAt", "Description", "IsActive", "Name", "PricePerKg", "TurnaroundHours", "UpdatedAt" },
                values: new object[,]
                {
                    { 1, "wash-dry-fold", new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)), "Everyday clothes washed, dried, and neatly folded.", true, "Wash, Dry & Fold", 30m, 24, new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)) },
                    { 2, "wash-dry-press", new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)), "Clothes washed, dried, and pressed for a ready-to-wear finish.", true, "Wash, Dry & Press", 50m, 48, new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)) },
                    { 3, "heavy-laundry", new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)), "For bedsheets, towels, tablecloths, and other heavier household laundry.", true, "Heavy Laundry", 40m, 48, new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)) },
                    { 4, "comforter-curtains", new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)), "Special care for bulky bedding and curtains.", true, "Comforters & Curtains", 70m, 72, new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)) }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Services_Code",
                table: "Services",
                column: "Code",
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_BagsCount",
                table: "Orders",
                sql: "[BagsCount] IS NULL OR [BagsCount] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_PreferredPaymentMethod",
                table: "Orders",
                sql: "[PreferredPaymentMethod] IN ('Cash', 'GCash', 'Maya')");

            migrationBuilder.CreateIndex(
                name: "IX_AddOns_Code",
                table: "AddOns",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_OrderAddOns_AddOnId",
                table: "OrderAddOns",
                column: "AddOnId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OrderAddOns");

            migrationBuilder.DropTable(
                name: "AddOns");

            migrationBuilder.DropIndex(
                name: "IX_Services_Code",
                table: "Services");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_BagsCount",
                table: "Orders");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_PreferredPaymentMethod",
                table: "Orders");

            migrationBuilder.DeleteData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "Services",
                keyColumn: "ServiceId",
                keyValue: 4);

            migrationBuilder.DropColumn(
                name: "Code",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "BagsCount",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "PreferredPaymentMethod",
                table: "Orders");
        }
    }
}
