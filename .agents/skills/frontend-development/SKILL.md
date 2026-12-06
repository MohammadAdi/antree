---
name: frontend-development
description: Implement or review approved Next.js App Router journeys.
---

# Frontend Development

Read the repository's `AGENTS.md`, the [UI and UX standards](../../../docs/design/ui-ux-standards.md), and the applicable prototype interface or approved API contract when available. Apply the current phase gate before editing.

## Procedure

Map route and component boundaries using [ADR 002](../../../docs/decisions/002-frontend-clean-architecture.md). Keep role-specific ports in Application and adapters in Infrastructure. Select adapters at the App Router entry point. During prototyping, place typed queue operations and simulated status updates behind mock adapters and use synthetic fixtures. After backend approval, connect real adapters behind the same interface and refresh the authoritative snapshot when subscription continuity is lost. Represent loading, failures, stale data, and reconnects in both phases.

## Constraints

Use TypeScript and Tailwind. Keep the Next.js app portable to Docker. Leave production rules, authentication decisions, and tenant enforcement in authoritative backend boundaries. Avoid caching scoped data in shared responses.

## Validation

Check intended viewports, keyboard use, failed requests, duplicate submissions, scope changes, and realtime recovery.
