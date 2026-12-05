using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Antree.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddOperatorActivation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_staff_accounts_tenant_id_branch_id",
                table: "staff_accounts");

            migrationBuilder.AddColumn<Guid>(
                name: "security_version",
                table: "staff_sessions",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<string>(
                name: "activation_digest",
                table: "staff_accounts",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "activation_expires_at",
                table: "staff_accounts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "counter_id",
                table: "staff_accounts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_active",
                table: "staff_accounts",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<Guid>(
                name: "security_version",
                table: "staff_accounts",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateIndex(
                name: "ix_staff_accounts_activation_digest",
                table: "staff_accounts",
                column: "activation_digest",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_staff_accounts_tenant_id_branch_id_counter_id",
                table: "staff_accounts",
                columns: new[] { "tenant_id", "branch_id", "counter_id" });

            migrationBuilder.AddForeignKey(
                name: "fk_staff_accounts_counters_tenant_id_branch_id_counter_id",
                table: "staff_accounts",
                columns: new[] { "tenant_id", "branch_id", "counter_id" },
                principalTable: "counters",
                principalColumns: new[] { "tenant_id", "branch_id", "id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_staff_accounts_counters_tenant_id_branch_id_counter_id",
                table: "staff_accounts");

            migrationBuilder.DropIndex(
                name: "ix_staff_accounts_activation_digest",
                table: "staff_accounts");

            migrationBuilder.DropIndex(
                name: "ix_staff_accounts_tenant_id_branch_id_counter_id",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "security_version",
                table: "staff_sessions");

            migrationBuilder.DropColumn(
                name: "activation_digest",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "activation_expires_at",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "counter_id",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "is_active",
                table: "staff_accounts");

            migrationBuilder.DropColumn(
                name: "security_version",
                table: "staff_accounts");

            migrationBuilder.CreateIndex(
                name: "ix_staff_accounts_tenant_id_branch_id",
                table: "staff_accounts",
                columns: new[] { "tenant_id", "branch_id" });
        }
    }
}
