---
name: deployment
description: Design or verify approved Antree CI, Compose, VPS delivery, or recovery.
---

# Deployment

Read the repository's `AGENTS.md` and docs/architecture/technical-architecture.md and docs/engineering/definition-of-done.md. Apply the current phase gate before editing.

## Procedure

Inventory recurring costs, deployment dependencies, and secrets. Define GitHub Actions checks, health probes, Compose startup, migration order, backup restoration, and rollout recovery. Record staging or local evidence before a production change.

## Constraints

Keep estimated initial costs below IDR 500,000/month. Require human approval for spending and production deployment. Use least-privilege credentials and keep PostgreSQL access private.

## Validation

Verify build and configuration checks, health, backups and restoration, failure recovery, and actual monthly cost assumptions before release.
