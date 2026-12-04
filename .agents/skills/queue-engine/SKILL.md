---
name: queue-engine
description: Define or implement ticket lifecycle, numbering, claiming, and dispatch rules.
---

# Queue Engine

Read the repository's `AGENTS.md` and docs/business/business-rules.md and docs/architecture/domain-model.md. Apply the current phase gate before editing.

## Procedure

Write the transition and eligibility table first. Define a deterministic tie-breaker, dispatch transaction boundary, and repeated-command outcome. Route manual and automatic dispatch through shared invariants and publish updates after commit.

## Constraints

Build against approved ordering and status rules. Use the unified engine and guard against duplicate assignments under competing calls.

## Validation

Exercise empty queues, ties, duplicate requests, invalid transitions, simultaneous claims in PostgreSQL, and failed writes producing no successful update.
