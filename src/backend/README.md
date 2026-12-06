# Antree queue API

The queue API implements [BR-006 through BR-008](../../docs/business/business-rules.md) using ASP.NET Core controllers, MediatR, FluentValidation, EF Core with PostgreSQL, and SignalR. The Vercel preview uses synthetic data. Use the local API to exercise branch setup and real-time updates together.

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

## Branch staff access

ANT-06 adds scoped staff sessions for one existing branch. To provision the first Branch Admin, a designated tenant owner or platform operator uses a trusted terminal after applying the migrations. Set `ANTREE_BOOTSTRAP_TENANT_ID`, `ANTREE_BOOTSTRAP_BRANCH_ID`, `ANTREE_BOOTSTRAP_ADMIN_EMAIL`, and `ANTREE_BOOTSTRAP_ADMIN_PASSWORD` in the process environment. The password needs at least 12 characters. Run:

```sh
dotnet run --project src/backend/Antree.Api -- --provision-branch-admin
```

The command refuses an invalid tenant and branch pairing or a duplicate email. It hashes the password with ASP.NET Core Identity's password hasher. Keep the bootstrap credential out of version control and shell history, and unset the environment variable after use.

Use same-origin requests for the staff flow. The session cookie is HttpOnly, uses SameSite Strict, and requires HTTPS outside Development. The PostgreSQL session expires after eight hours. Sign-out deletes its server-side record. Public QR and display routes remain anonymous.

| Route | Behavior |
| --- | --- |
| `GET /api/staff/antiforgery` | Sets the antiforgery cookie and returns `requestToken`. Fetch again after signing in to bind a new token to the authenticated user. |
| `POST /api/staff/sign-in` | Accepts `email` and `password` with `X-CSRF-TOKEN`. A valid sign-in sets the session cookie and returns the authorized branch context. Invalid credentials return `401`. |
| `GET /api/staff/me` | Returns the current staff ID, role, tenant, branch ID, and branch name. |
| `POST /api/staff/sign-out` | Requires the session and `X-CSRF-TOKEN`. Revokes the session and returns `204`. |
| `GET /api/tenants/{tenantId}/branches/{branchId}/admin/context` | Requires the Branch Admin role and both route IDs to match the authenticated scope. |

### Branch setup and operator access

Administrative routes use the branch from the authenticated session. All staff writes require `X-CSRF-TOKEN`. An operator can read and act at the assigned counter. The admin shares a single-use activation link privately. It expires after 24 hours, and the operator sets their own password.

| Route | Behavior |
| --- | --- |
| `GET /api/staff/admin/configuration` | Returns services and counters for the Branch Admin's branch. |
| `POST /api/staff/admin/services` | Creates a service given `name` and a branch-unique `prefix`. |
| `POST /api/staff/admin/counters` | Creates a counter given `name` and a `serviceId` in the same branch. |
| `GET /api/staff/admin/operators` | Lists operator emails, access states, and counter assignments. |
| `POST /api/staff/admin/operators` | Accepts `email` and `counterId`. For an invitation, returns the activation token and expiry in this response. |
| `DELETE /api/staff/admin/operators/{id}` | Revokes access and invalidates existing operator sessions. |
| `POST /api/staff/activate` | Lets an invitee set a password with `token`, `password`, and an anonymous antiforgery token. |
| `GET /api/staff/operator/counter` | Returns the signed-in operator's assigned counter and queue state. |
| `POST /api/staff/operator/counter/call-next` | Calls the next ticket with an idempotent client `requestId`. |
| `POST /api/staff/operator/counter/tickets/{ticketId}/complete` | Completes a ticket called by the assigned counter. |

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

For the staff regression, use only a synthetic local database. Provision `admin@example.invalid` in the Menteng fixture branch through the bootstrap command. Load [staff_fixture.sql](../../tests/backend/staff_fixture.sql) to add the synthetic operator for the same branch. Both fixture accounts use the test password. Set `ANTREE_STAFF_TEST_PASSWORD` for the test process and run `python3 tests/backend/staff_access.py`. The test checks generic credential rejection, CSRF, tenant and branch scope, role enforcement, and server-side sign-out.

For `python3 tests/backend/branch_admin.py`, use a separate, freshly migrated database. Load only the three branch rows at the start of `seed.sql`. Provision `admin@example.invalid` in Menteng and `other-admin@example.invalid` in Kemang with the same synthetic `ANTREE_STAFF_TEST_PASSWORD`. The test creates the services, counters, and operator accounts and checks activation, access revocation, concurrent calls, and branch isolation.

## Company and branch profiles

Apply all migrations before provisioning an Owner. In a trusted terminal, set `ANTREE_BOOTSTRAP_TENANT_ID`, `ANTREE_BOOTSTRAP_COMPANY_NAME`, `ANTREE_BOOTSTRAP_OWNER_EMAIL`, and `ANTREE_BOOTSTRAP_OWNER_PASSWORD` in the process environment. Use a password of at least 12 characters and remove it from the environment after provisioning.

```sh
dotnet run --project src/backend/Antree.Api -- --provision-owner
```

The command creates the Company when necessary and adds the Owner. An Owner session has a Company scope and null branch fields. Use the Branch Admin bootstrap command with the new branch ID when a new branch needs its first admin.

| Route | Scope |
| --- | --- |
| `GET/PUT /api/staff/owner/company` | Owner's Company profile, optional HTTPS logo URL, and theme |
| `GET/POST /api/staff/owner/branches` | List branches or create a branch in the Owner's Company |
| `PUT /api/staff/owner/branches/{branchId}` | Update a branch in the Owner's Company |
| `GET/PUT /api/staff/admin/branch-profile` | Branch Admin's assigned branch |
| `GET /api/staff/owner/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD&branchId={id}` | Owner's aggregate daily and branch counts for up to 31 inclusive days |
| `GET /api/tenants/{tenantId}/branches/{branchId}/identity` | Public Company name, logo URL, theme, branch name, and time zone |

Analytics assigns issued, called, and completed events to the calendar date in the branch time zone. Average wait and nearest-rank P90 use the time from issue to first call. Historical completions without a completion timestamp are excluded from period completion counts. Existing branches default to `Asia/Jakarta`.

Run `python3 tests/backend/company_profiles.py` after the Branch Admin regression. Provision `owner@example.invalid` and `other-owner@example.invalid` for the two fixture tenants with the same synthetic test password before running it.
