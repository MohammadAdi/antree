---
name: security-review
description: Perform a defensive review of Antree code, configuration, or proposed architecture.
---

# Security Review

Read the repository's `AGENTS.md` and AGENTS.md, docs/architecture/technical-architecture.md, and applicable ADRs. Apply the current phase gate before editing.

## Procedure

Trace trust boundaries from public QR routes, authenticated APIs, SignalR, and data access. Review authorization, identifier scope, abuse limits, logging, and secret handling. Classify findings by impact and affected scope.

## Constraints

Review within authorized Antree environments using sanitized data. Keep evidence free of live credentials and personal data.

## Validation

Record affected path, expected control, observed gap, remediation, and a safe regression check. Escalate suspected exposure promptly.
