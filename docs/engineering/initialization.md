# Project initialization checklist

- [x] Audit the baseline and record the repository state.
- [x] Capture confirmed constraints and MVP exclusions.
- [x] Add canonical instructions, seven roles, eleven skills, and indexed templates.
- [x] Prepare and validate the local review changes.
- [ ] Repository owner establishes or authorizes a GitHub PR base.
- [ ] Product Owner approves the foundation and authorizes application development.
- [ ] Resolve decisions needed by the first implementation slice.

## Recommended repository layout

```text
AGENTS.md
README.md
.codex/agents/
.agents/skills/
docs/
  business/
  product/
  architecture/
  design/
  engineering/
  decisions/
  sprints/
```

Proposed after implementation approval: `src/backend/` for the API, `src/frontend/` for the Next.js app, `tests/` for backend and cross-system coverage, `infra/` for Compose and deployment assets, and `.github/workflows/` for CI. Create paths as approved work needs them.

## Recommended next phase

Run a Product Owner discovery and design review. Select the pilot segment and branch workflow, confirm authorization, QR privacy, queue policies, and launch subscription requirements, and approve acceptance criteria and an itemized infrastructure estimate.

After implementation approval, deliver a thin slice with one branch, QR signup, operator call and completion, and scoped live status. Demonstrate isolation with two tenants and concurrent call requests in PostgreSQL. Sequence multi-stage behavior and automatic dispatch through the same engine.
