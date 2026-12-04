# Antree project instructions

## Read first

1. Read this file and the [documentation index](docs/README.md).
2. Read the [business profile](docs/business/business-profile.md), [MVP scope](docs/product/mvp-scope.md), and [technical architecture](docs/architecture/technical-architecture.md).
3. Read the [phase checklist](docs/engineering/initialization.md), applicable requirements and accepted [ADRs](docs/decisions/README.md), then the assigned role and task skills in the [AI team guide](docs/engineering/ai-team.md).

## Business and architecture

- Keep initial recurring infrastructure below IDR 500,000/month. Favor self-service onboarding, affordable subscriptions, and low operating effort as adoption grows from small businesses to enterprises.
- Use one queue engine across industries. A single-stage queue is a one-stage workflow. Support sequential stages and manual or automatic dispatch. Follow the approved MVP scope.
- Use .NET 10 ASP.NET Core controller APIs, a lightweight modular monolith with Clean Architecture, CQRS with MediatR, FluentValidation, EF Core, PostgreSQL with snake_case names, and SignalR. Use repositories where domain persistence benefits from a boundary. Keep domain rules independent of HTTP and storage.
- Use Next.js App Router, TypeScript, and Tailwind CSS. Plan Docker Compose, GitHub Actions, and low-cost VPS deployment.

## Development workflow and coding standards

- Inspect the base and working tree. Preserve existing work and trace changes to approved requirements and acceptance criteria. Use focused review branches and PRs.
- Keep controllers thin, module ownership explicit, and interfaces small. Make invariant-changing writes atomic and specify retry behavior. Keep business rules in the owning module.
- Derive tenant scope from verified identity or narrowly scoped public credentials. Verify branch access server-side and scope queries, writes, and SignalR delivery. Minimize customer data and exclude secrets and live payloads from the repository and logs.
- Exercise domain transitions, PostgreSQL behavior and concurrency, tenant and branch isolation, and changed user journeys as applicable. Report checks and gaps using the [Definition of Done](docs/engineering/definition-of-done.md).
- Write technical documentation in English Markdown and use Mermaid for business and architecture diagrams. Label requirements Confirmed, Proposed, or Pending. Record approved architecture changes in ADRs and link decisions to affected requirements.

## Collaboration and approval

- The orchestrator owns integration. When delegation is authorized, give specialists a revision, exclusive write scope, acceptance criteria, and required reading. Specialists return changes, verification evidence, and open decisions.
- Obtain Product Owner approval before application development or changes to requirements, business rules, or MVP scope. Obtain appropriate human approval for paid services, production deployments, destructive operations, and changes to accepted architecture or security decisions.
- Foundation work covers documentation, role profiles, and skills. Application code, framework scaffolding, migrations, infrastructure provisioning, and direct pushes to main are outside this phase. Wait for Product Owner approval before implementation.
