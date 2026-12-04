---
name: workflow-engine
description: Design or change sequential stages and industry templates.
---

# Workflow Engine

Read the repository's `AGENTS.md` and docs/business/business-flow.md and docs/architecture/domain-model.md. Apply the current phase gate before editing.

## Procedure

Model a one-stage workflow and ordered multi-stage workflows with the same transitions. Define how templates become branch configurations and how edits affect active tickets. Specify completion and retry behavior.

## Constraints

Keep advanced branching out of the MVP. Resolve versioning and in-flight behavior with the Product Owner and architecture reviewer.

## Validation

Verify one-stage completion, next-stage progression, final completion, repeated transitions, and behavior after editing configuration.
