using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Antree.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCompanyProfilesAndTicketCompletion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_staff_accounts_branches_tenant_id_branch_id",
                table: "staff_accounts");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "completed_at",
                table: "tickets",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "branch_id",
                table: "staff_accounts",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AddColumn<string>(
                name: "address",
                table: "branches",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "email",
                table: "branches",
                type: "character varying(254)",
                maxLength: 254,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "hours",
                table: "branches",
                type: "character varying(140)",
                maxLength: 140,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "location",
                table: "branches",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "phone",
                table: "branches",
                type: "character varying(40)",
                maxLength: 40,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "time_zone",
                table: "branches",
                type: "character varying(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "Asia/Jakarta");

            migrationBuilder.CreateTable(
                name: "companies",
                columns: table => new
                {
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    company_type = table.Column<string>(type: "character varying(70)", maxLength: 70, nullable: false, defaultValue: ""),
                    address = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false, defaultValue: ""),
                    email = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: false, defaultValue: ""),
                    phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false, defaultValue: ""),
                    website = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false, defaultValue: ""),
                    logo_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false, defaultValue: ""),
                    theme = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false, defaultValue: "green")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_companies", x => x.tenant_id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_called_at",
                table: "tickets",
                columns: new[] { "tenant_id", "called_at" });

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_completed_at",
                table: "tickets",
                columns: new[] { "tenant_id", "completed_at" });

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_created_at",
                table: "tickets",
                columns: new[] { "tenant_id", "created_at" });

            migrationBuilder.AddCheckConstraint(
                name: "ck_staff_accounts_scope",
                table: "staff_accounts",
                sql: "(role = 'Owner' AND branch_id IS NULL AND counter_id IS NULL) OR (role <> 'Owner' AND branch_id IS NOT NULL)");

            migrationBuilder.AddForeignKey(
                name: "fk_staff_accounts_branches_tenant_id_branch_id",
                table: "staff_accounts",
                columns: new[] { "tenant_id", "branch_id" },
                principalTable: "branches",
                principalColumns: new[] { "tenant_id", "id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_staff_accounts_branches_tenant_id_branch_id",
                table: "staff_accounts");

            migrationBuilder.DropTable(
                name: "companies");

            migrationBuilder.DropIndex(
                name: "ix_tickets_tenant_id_called_at",
                table: "tickets");

            migrationBuilder.DropIndex(
                name: "ix_tickets_tenant_id_completed_at",
                table: "tickets");

            migrationBuilder.DropIndex(
                name: "ix_tickets_tenant_id_created_at",
                table: "tickets");

            migrationBuilder.DropCheckConstraint(
                name: "ck_staff_accounts_scope",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "completed_at",
                table: "tickets");

            migrationBuilder.DropColumn(
                name: "address",
                table: "branches");

            migrationBuilder.DropColumn(
                name: "email",
                table: "branches");

            migrationBuilder.DropColumn(
                name: "hours",
                table: "branches");

            migrationBuilder.DropColumn(
                name: "location",
                table: "branches");

            migrationBuilder.DropColumn(
                name: "phone",
                table: "branches");

            migrationBuilder.DropColumn(
                name: "time_zone",
                table: "branches");

            migrationBuilder.AlterColumn<Guid>(
                name: "branch_id",
                table: "staff_accounts",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "fk_staff_accounts_branches_tenant_id_branch_id",
                table: "staff_accounts",
                columns: new[] { "tenant_id", "branch_id" },
                principalTable: "branches",
                principalColumns: new[] { "tenant_id", "id" },
                onDelete: ReferentialAction.Cascade);
        }
    }
}
