# Project initialization checklist

- [x] Audit the baseline and record the repository state.
- [x] Capture confirmed constraints and MVP exclusions.
- [x] Add canonical instructions, seven roles, eleven skills, and indexed templates.
- [x] Prepare and validate the local review changes.
- [ ] Repository owner establishes or authorizes a GitHub PR base.
- [ ] Product Owner approves the foundation and authorizes frontend prototyping.
- [ ] Agree on the pilot journey and the Vercel account and plan for GitHub-connected previews.
- [ ] Product Owner approves the frontend prototype and business requirements before backend implementation.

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

Proposed after the Product Owner authorizes prototyping: `src/frontend/` for the Next.js app. Once backend implementation is approved, add `src/backend/` for the API and `tests/` for backend and cross-system coverage. Add `infra/` for Compose and deployment assets and `.github/workflows/` for CI as approved work needs them.

## Recommended next phase

Select a pilot segment, branch workflow, and prototype acceptance criteria at a Product Owner discovery and design review.

Once prototyping is authorized, validate QR check-in, operator call and completion, and queue status on Vercel previews using mock adapters. Review feedback and settle authorization, QR privacy, queue rules, and launch subscription requirements before approving the backend. See the [development and deployment strategy](development-and-deployment.md).
