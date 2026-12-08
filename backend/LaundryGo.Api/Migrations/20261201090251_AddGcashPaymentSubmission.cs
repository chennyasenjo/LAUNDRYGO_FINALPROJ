using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LaundryGo.API.Migrations
{
    /// <inheritdoc />
    public partial class AddGcashPaymentSubmission : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SenderPhone",
                table: "Payments",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SubmissionNote",
                table: "Payments",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SenderPhone",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "SubmissionNote",
                table: "Payments");
        }
    }
}
