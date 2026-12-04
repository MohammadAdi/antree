---
name: database-migration
description: Plan, write, or review approved EF Core migrations after initialization.
---

# Database Migration

Read the repository's `AGENTS.md` and docs/architecture/technical-architecture.md and relevant ADRs. Apply the current phase gate before editing.

## Procedure

Inspect current PostgreSQL schema and representative data. Review generated SQL, locks, indexes, tenant constraints, and compatibility across releases. Document backfill, backup, verification, and recovery where relevant.

## Constraints

Keep snake_case naming. Obtain approval for destructive changes and production runs. Use representative sanitized data.

## Validation

Apply against a fresh database and a representative previous revision. Verify preservation, constraints, lock behavior where material, and recovery or forward repair.
