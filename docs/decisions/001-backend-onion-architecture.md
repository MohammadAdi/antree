# ADR 001 · Backend Onion Architecture

## Status

Accepted by the Product Owner for the backend service-queue slice.

## Decision

Keep a single deployable ASP.NET Core process with four .NET 10 projects in `src/backend/Antree.slnx`.

```mermaid
flowchart TD
    Api["Antree.Api"] --> Application["Antree.Application"]
    Api --> Infrastructure["Antree.Infrastructure"]
    Infrastructure --> Application
    Application --> Domain["Antree.Domain"]
```

Domain owns business state and invariants and has zero package or project references. Application owns CQRS requests, validation, read and write repository contracts, and services that orchestrate use cases. Infrastructure implements persistence using the scoped repository base, EF Core Code First, PostgreSQL, and migrations. API composes the layers, exposes ASP.NET Core Controllers, and hosts SignalR.

The queue write repository owns transaction boundaries and scoped row locks. The application command service publishes notifications after the repository reports a committed change. Query handlers use the read repository for projections. Repeated namespace imports live in the relevant project's GlobalUsings.cs.

Use no-fee open-source libraries. MediatR is pinned to [12.5.0 under Apache-2.0](https://www.nuget.org/packages/MediatR/12.5.0), and upgrades require checking the version's license terms. Framework and persistence choices remain within the existing .NET and PostgreSQL stack.

## Verification

Compile `Antree.slnx`, verify the project reference direction, compare the Code First model to the existing migration snapshot, and apply the unchanged migration to a fresh PostgreSQL database. Re-run tenant isolation, concurrent dispatch, and SignalR integration checks.
