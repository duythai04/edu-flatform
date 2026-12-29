using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EduPlatform.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAttendanceQr : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "QrExpiresAtUtc",
                table: "AttendanceSessions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "QrTokenHash",
                table: "AttendanceSessions",
                type: "varchar(64)",
                unicode: false,
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "QrExpiresAtUtc",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "QrTokenHash",
                table: "AttendanceSessions");
        }
    }
}
