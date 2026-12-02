using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.API.Migrations
{
    /// <inheritdoc />
    public partial class AddServicePhotos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PhotoContentType",
                table: "Services",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "PhotoData",
                table: "Services",
                type: "varbinary(max)",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "PhotoVersion",
                table: "Services",
                type: "uniqueidentifier",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PhotoContentType",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "PhotoData",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "PhotoVersion",
                table: "Services");
        }
    }
}
