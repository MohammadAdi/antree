using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Antree.Api.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialServiceQueues : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "branches",
                columns: table => new
                {
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_branches", x => new { x.tenant_id, x.id });
                });

            migrationBuilder.CreateTable(
                name: "service_queues",
                columns: table => new
                {
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    branch_id = table.Column<Guid>(type: "uuid", nullable: false),
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    prefix = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    next_sequence = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_service_queues", x => new { x.tenant_id, x.branch_id, x.id });
                    table.ForeignKey(
                        name: "fk_service_queues_branches_tenant_id_branch_id",
                        columns: x => new { x.tenant_id, x.branch_id },
                        principalTable: "branches",
                        principalColumns: new[] { "tenant_id", "id" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "counters",
                columns: table => new
                {
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    branch_id = table.Column<Guid>(type: "uuid", nullable: false),
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    service_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_counters", x => new { x.tenant_id, x.branch_id, x.id });
                    table.UniqueConstraint("ak_counters_tenant_id_branch_id_service_id_id", x => new { x.tenant_id, x.branch_id, x.service_id, x.id });
                    table.ForeignKey(
                        name: "fk_counters_service_queues_tenant_id_branch_id_service_id",
                        columns: x => new { x.tenant_id, x.branch_id, x.service_id },
                        principalTable: "service_queues",
                        principalColumns: new[] { "tenant_id", "branch_id", "id" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tickets",
                columns: table => new
                {
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    branch_id = table.Column<Guid>(type: "uuid", nullable: false),
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    service_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sequence = table.Column<long>(type: "bigint", nullable: false),
                    number = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    registration_request_id = table.Column<Guid>(type: "uuid", nullable: false),
                    dispatch_request_id = table.Column<Guid>(type: "uuid", nullable: true),
                    status = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    counter_id = table.Column<Guid>(type: "uuid", nullable: true),
                    counter_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    called_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tickets", x => new { x.tenant_id, x.branch_id, x.id });
                    table.ForeignKey(
                        name: "fk_tickets_counters_tenant_id_branch_id_service_id_counter_id",
                        columns: x => new { x.tenant_id, x.branch_id, x.service_id, x.counter_id },
                        principalTable: "counters",
                        principalColumns: new[] { "tenant_id", "branch_id", "service_id", "id" });
                    table.ForeignKey(
                        name: "fk_tickets_service_queues_tenant_id_branch_id_service_id",
                        columns: x => new { x.tenant_id, x.branch_id, x.service_id },
                        principalTable: "service_queues",
                        principalColumns: new[] { "tenant_id", "branch_id", "id" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_service_queues_tenant_id_branch_id_prefix",
                table: "service_queues",
                columns: new[] { "tenant_id", "branch_id", "prefix" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_counter_id",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "counter_id" },
                unique: true,
                filter: "status = 'Called' AND counter_id IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_counter_id_dispatch_request_id",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "counter_id", "dispatch_request_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_service_id_counter_id",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "service_id", "counter_id" });

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_service_id_registration_request",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "service_id", "registration_request_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_service_id_sequence",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "service_id", "sequence" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tickets_tenant_id_branch_id_service_id_status_sequence",
                table: "tickets",
                columns: new[] { "tenant_id", "branch_id", "service_id", "status", "sequence" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tickets");

            migrationBuilder.DropTable(
                name: "counters");

            migrationBuilder.DropTable(
                name: "service_queues");

            migrationBuilder.DropTable(
                name: "branches");
        }
    }
}
