---
name: frontend-development
description: Implement or review approved Next.js App Router journeys.
---

# Frontend Development

Read the repository's `AGENTS.md` and docs/design/README.md and approved API contracts. Apply the current phase gate before editing.

## Procedure

Map route and component boundaries, use typed API contracts, and add client components for interaction and realtime subscriptions. Represent loading, failures, stale data, and reconnects. Refresh the authoritative snapshot when subscription continuity is lost.

## Constraints

Use TypeScript and Tailwind. Keep authentication and tenant permissions server-enforced and avoid caching scoped data in shared responses.

## Validation

Check intended viewports, keyboard use, failed requests, duplicate submissions, scope changes, and realtime recovery.
