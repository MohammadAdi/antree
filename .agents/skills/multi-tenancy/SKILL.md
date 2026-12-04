---
name: multi-tenancy
description: Design or review tenant and branch boundaries in Antree.
---

# Multi Tenancy

Read the repository's `AGENTS.md` and docs/architecture/domain-model.md and accepted tenancy ADRs. Apply the current phase gate before editing.

## Procedure

Map which records belong to a tenant or branch. Resolve scope from authenticated membership or a narrowly scoped public token. Apply scope to reads, writes, reports, and SignalR groups. Check how database constraints protect ownership.

## Constraints

Treat URL, form, and header identifiers as inputs to verify. Keep authorization effective even if an ORM query filter is bypassed by application code.

## Validation

Check two tenants and two branches with read, write, identifier substitution, and realtime subscription cases. Confirm public endpoints return only authorized fields.
