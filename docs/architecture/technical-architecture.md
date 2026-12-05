# Technical architecture template

## Confirmed constraints

The Next.js App Router frontend uses TypeScript, Tailwind CSS, and feature-oriented Clean Architecture with replaceable adapters. See [ADR 002](../decisions/002-frontend-clean-architecture.md). Use GitHub-connected Vercel previews and keep the frontend portable to Docker. See the [development and deployment strategy](../engineering/development-and-deployment.md).

The backend uses .NET 10 ASP.NET Core Controllers, MediatR CQRS, FluentValidation, EF Core Code First, PostgreSQL with snake_case names, and SignalR. [ADR 001](../decisions/001-backend-onion-architecture.md) defines the four Onion Architecture projects and their dependency direction.

## Proposed production deployment and boundaries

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

A single VPS and PostgreSQL instance are post-prototype production candidates. Document expected load, backups and recovery, failure tolerance, monthly costs including storage, and upgrade triggers before approval.

## Architecture template

For each revision record goals, approved constraints, diagrams, module boundaries and dependencies, public interfaces, data ownership, isolation approach, concurrency and delivery guarantees, security controls, operational targets, cost assumptions, and ADR links.

Pending decisions include identity provider and authorization matrix, tenant storage and isolation strategy, dispatch concurrency and notification reliability, hosting and backup targets, and approved dependency distribution terms or costs.
