# Antree queue API

This slice implements [BR-006 through BR-008](../../docs/business/business-rules.md) using ASP.NET Core controllers, MediatR, FluentValidation, EF Core with PostgreSQL, and SignalR. The web prototype remains on its mock adapter.

## Solution layout

Build with `dotnet build src/backend/Antree.slnx`.

| Project | Owns |
| --- | --- |
| `Antree.Domain` | Queue entities and invariants |
| `Antree.Application` | CQRS, contracts, validators, and queue services |
| `Antree.Infrastructure` | Scoped SQL repositories, EF Core model, and migrations |
| `Antree.Api` | Controllers, authentication, SignalR, and dependency registration |

See [ADR 001](../../docs/decisions/001-backend-onion-architecture.md) for dependency direction and the MediatR license decision.

## Local development

Use .NET SDK 10, PostgreSQL 17, and the EF Core 10 CLI. Create an empty local database and set `ConnectionStrings__Queue` to its Npgsql connection string. Keep credentials outside tracked files.

From the repository root, apply the migration and start the API.

```sh
dotnet ef database update --project src/backend/Antree.Infrastructure --startup-project src/backend/Antree.Api
ASPNETCORE_ENVIRONMENT=Development dotnet run --project src/backend/Antree.Api --urls http://127.0.0.1:5080
```

The migration defines the schema. Load [synthetic fixtures](../../tests/backend/seed.sql) into an empty migrated database with `psql -v ON_ERROR_STOP=1 -f tests/backend/seed.sql` for local review. Use a separate database for actual customer data.

For future Code First changes, use `dotnet ef migrations add <Name> --project src/backend/Antree.Infrastructure --startup-project src/backend/Antree.Api --output-dir Migrations`. Review generated SQL before applying it to a shared database.

Each local operator grant takes four environment variables. Use `Pilot__Operators__0__TenantId`, `Pilot__Operators__0__BranchId`, `Pilot__Operators__0__CounterId`, and `Pilot__Operators__0__Key`. Generate an independent high-entropy key of at least 32 characters per operator. Increment the array index for each additional operator. This development-only scheme fails closed outside `Development`. Production needs a reviewed identity provider and operator permission model before exposure.

## HTTP contract

All routes below are relative to `/api/tenants/{tenantId}/branches/{branchId}`.

| Route | Behavior |
| --- | --- |
| `GET /` | Returns the branch name and available services. Use this information to show the service selection when needed. |
| `POST /tickets` | Issues a ticket from the requested `serviceId` with a client-generated UUID `requestId`. Reuse that ID for transport retries within the same service. Returns `201` for a new ticket and `200` for a retry. |
| `GET /tickets/{ticketId}` | Returns the ticket status and the destination once called. Treat its random ID as a ticket-scoped credential. |
| `GET /display` | Returns active call numbers and counter names. Ticket IDs stay out of the public display. |
| `GET /counters/{counterId}` | With `Authorization: Pilot <key>` for this counter, returns its assigned service, active ticket, and waiting count. |
| `POST /counters/{counterId}/call-next` | Requires the same authorization and a UUID `requestId`. Returns `204` for an empty queue or `409` when the counter is busy. Repeating a successful request ID returns the previously assigned ticket in its current state. |
| `POST /counters/{counterId}/tickets/{ticketId}/complete` | Completes the ticket at the calling counter. A retry returns the completed ticket. |

The public branch route is a catalog for QR entry. The API collects no customer names or contact information. PostgreSQL locks serialize counter and service operations, and composite constraints protect service and counter ownership. The pilot uses monotonic numbers per service. Business-day resets remain an open decision.

## Realtime contract

Connect to `/hubs/queue` and call `WatchTicket(tenantId, branchId, ticketId)` or `WatchDisplay(tenantId, branchId)`. Listen for `QueueChanged`, then fetch the corresponding HTTP snapshot. Join before the initial fetch. On reconnect, rejoin and fetch again. The API sends notifications after the transaction commits. SignalR has no durable replay in this slice.

## Integration checks

Load the synthetic fixtures into a fresh database. Configure three operator grants in order for Loket 1, Loket 2, and Loket Teller using the tenant, branch, and counter IDs in the seed SQL. Export the same key variables for the test client and run `python3 tests/backend/service_queues.py` against the local API. The test mutates the fixture database and expects a fresh seed for each run.

With Node.js 22 or later, run `node tests/backend/realtime.mjs` after the HTTP integration check to verify SignalR group scope and recovery after reconnect.
