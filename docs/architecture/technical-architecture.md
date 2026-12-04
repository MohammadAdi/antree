# Technical architecture template

## Confirmed constraints

Use .NET 10 ASP.NET Core controllers, a lightweight Clean Architecture modular monolith, MediatR CQRS, FluentValidation, EF Core, PostgreSQL with snake_case names, and SignalR. Apply repositories where justified. The web app uses Next.js App Router, TypeScript, and Tailwind CSS. Plan Docker Compose, GitHub Actions, and a low-cost VPS within the initial budget.

## Proposed deployment and boundaries

```mermaid
flowchart LR
    Client["Customer, operator, admin, display"] --> Web["Next.js web app"]
    Client -->|"Scoped API and SignalR"| API
    Web -->|"Server-side requests where needed"| API
    subgraph VPS["Single VPS candidate"]
        Web
        API["ASP.NET Core modular monolith"]
        API --> DB[("PostgreSQL")]
    end
```

Candidate module boundaries are Tenancy and Access, Queue and Workflow, Reporting, and Subscriptions. Queue and Workflow owns ticket state and stage progression. Controllers call application use cases, which apply policy and delegate invariants to the domain. Infrastructure provides persistence and committed-state notifications. For reconnects, favor an authorized snapshot followed by scoped updates.

A single VPS and PostgreSQL instance are cost-control candidates. Document expected load, backups and recovery, failure tolerance, monthly costs including storage, and upgrade triggers before approval.

## Architecture template

For each revision record goals, approved constraints, diagrams, module boundaries and dependencies, public interfaces, data ownership, isolation approach, concurrency and delivery guarantees, security controls, operational targets, cost assumptions, and ADR links.

Pending decisions include identity provider and authorization matrix, tenant storage and isolation strategy, dispatch concurrency and notification reliability, hosting and backup targets, and approved dependency distribution terms or costs.
