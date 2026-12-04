---
name: backend-api-development
description: Design or implement Antree ASP.NET Core controller APIs.
---

# Backend Api Development

Read the repository's `AGENTS.md` and docs/architecture/technical-architecture.md and relevant product requirements. Apply the current phase gate before editing.

## Procedure

Define request, response, scope, and failure contracts. Use controllers for transport, FluentValidation at application boundaries, and MediatR for commands and queries. Enforce invariants in the owning module and scope EF Core operations.

## Constraints

Use .NET 10, PostgreSQL snake_case naming, and explicit transaction boundaries where needed. Add a repository only when the domain boundary benefits.

## Validation

Check success and error contracts, authorization failures, validation, PostgreSQL integration, and commit-before-notification behavior where applicable.
