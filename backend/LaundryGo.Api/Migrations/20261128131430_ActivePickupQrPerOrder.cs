using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.Api.Migrations
{
    /// <inheritdoc />
    public partial class ActivePickupQrPerOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_PickupTokens_OrderId",
                table: "PickupTokens",
                column: "OrderId",
                unique: true,
                filter: "[UsedAt] IS NULL AND [RevokedAt] IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PickupTokens_OrderId",
                table: "PickupTokens");
        }
    }
}
