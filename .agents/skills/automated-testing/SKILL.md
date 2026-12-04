---
name: automated-testing
description: Plan or add automated coverage for approved Antree changes.
---

# Automated Testing

Read the repository's `AGENTS.md` and docs/engineering/definition-of-done.md and affected business rules. Apply the current phase gate before editing.

## Procedure

Map acceptance criteria to domain, PostgreSQL integration, or browser tests. Use deterministic fixtures for two tenants and relevant branches. Exercise duplicate and concurrent operations with assertions on stored outcomes.

## Constraints

Use real PostgreSQL for provider-specific semantics and keep fixtures isolated. Focus browser tests on meaningful end-to-end paths.

## Validation

Run relevant checks, record commands and outcomes, and review failure-path assertions for changes to tenant scope, dispatch, or realtime recovery.
