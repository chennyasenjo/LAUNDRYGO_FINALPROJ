using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.API.Migrations
{
    /// <inheritdoc />
    public partial class AddAddOnDescription : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "AddOns",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 1,
                column: "Description",
                value: "Softens fabrics and leaves a fresh, lasting scent.");

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 2,
                column: "Description",
                value: "A thorough second rinse for sensitive skin or heavy loads.");

            migrationBuilder.UpdateData(
                table: "AddOns",
                keyColumn: "AddOnId",
                keyValue: 3,
                column: "Description",
                value: "Targeted pre-wash treatment for tough stains.");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Description",
                table: "AddOns");
        }
    }
}
