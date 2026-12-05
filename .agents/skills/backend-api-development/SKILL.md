---
name: backend-api-development
description: Design or implement Antree ASP.NET Core controller APIs.
---

# Backend Api Development

Read the repository's `AGENTS.md` and docs/architecture/technical-architecture.md and relevant product requirements. Apply the current phase gate before editing.

## Procedure

Define request, response, scope, and failure contracts. Use controllers for transport, FluentValidation at request boundaries, and MediatR for commands and queries. Keep use-case orchestration in Application services and invariants in Domain. Queries use a read repository and commands use a write repository.

## Constraints

Follow the project references in [ADR 001](../../../docs/decisions/001-backend-onion-architecture.md). Keep EF Core Code First models, migrations, and repository implementations in Infrastructure. Use the scoped repository base for branch-owned EF queries. Use PostgreSQL snake_case naming and explicit transactions for writes that span invariants. Put recurring imports in each project's GlobalUsings.cs. Use packages with reviewed no-fee open-source licenses.

## Validation

Build the solution and verify the project reference direction. Check success and error contracts, authorization, validation, migration compatibility, PostgreSQL integration, and commit-before-notification behavior where applicable.
