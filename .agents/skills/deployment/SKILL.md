---
name: deployment
description: Design or verify approved Antree Vercel previews, CI, Compose, production delivery, or recovery.
---

# Deployment

Read the repository's `AGENTS.md` and docs/architecture/technical-architecture.md and docs/engineering/definition-of-done.md. Apply the current phase gate before editing.

## Procedure

For the prototype, follow docs/engineering/development-and-deployment.md and verify GitHub-connected Vercel previews with synthetic data. For later production delivery, inventory recurring costs, dependencies, and secrets. Define CI checks, health probes, Compose startup, migration order, backup restoration, and rollout recovery.

## Constraints

Keep estimated initial costs below IDR 500,000/month. Defer VPS provisioning through the prototype phase. Require human approval for spending and production deployment. Use least-privilege credentials and keep PostgreSQL access private.

## Validation

Verify that a prototype PR update produces a new preview and that no live data is exposed. Before a production release, verify build and configuration checks, health, restoration, failure recovery, and current cost estimates.
