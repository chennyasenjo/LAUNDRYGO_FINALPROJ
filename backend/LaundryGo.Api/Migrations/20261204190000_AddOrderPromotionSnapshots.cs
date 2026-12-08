using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.Api.Migrations;

public partial class AddOrderPromotionSnapshots : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "PromotionTitleSnapshot",
            table: "Orders",
            type: "nvarchar(120)",
            maxLength: 120,
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "PromotionDiscountPercent",
            table: "Orders",
            type: "decimal(5,2)",
            precision: 5,
            scale: 2,
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "PromotionDiscountAmount",
            table: "Orders",
            type: "decimal(12,2)",
            precision: 12,
            scale: 2,
            nullable: false,
            defaultValue: 0m);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "PromotionTitleSnapshot", table: "Orders");
        migrationBuilder.DropColumn(name: "PromotionDiscountPercent", table: "Orders");
        migrationBuilder.DropColumn(name: "PromotionDiscountAmount", table: "Orders");
    }
}
