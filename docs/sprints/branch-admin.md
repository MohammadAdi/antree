# Branch Admin sprint

## Review summary

**Status** The Product Owner approved ANT-06 through ANT-10 on 5 December 2026 after reviewing the sprint plan. ANT-06 is on `main` with the staff API and admin sign-in. This sprint bundles the remaining changes for review. [Sprint plan](https://github.com/MohammadAdi/antree/pull/6) · [Staff API](https://github.com/MohammadAdi/antree/pull/7) · [Admin sign-in](https://github.com/MohammadAdi/antree/pull/9)

**Goal** An admin of an existing branch configures services and counters, gives an operator access, and verifies the public QR flow. Complete the pilot scenario with a Teller ticket that reaches the assigned counter and appears on the public display.

**Scope** ANT-07 through ANT-10, with ANT-06 as a regression check. The frontend queue integration is on `main`. The hosted pilot is tracked by ANT-05. [Product backlog](../product/product-backlog.md) · [Queue integration](https://github.com/MohammadAdi/antree/pull/8)

## Pilot implementation decisions

| Decision | Pilot behavior |
| --- | --- |
| First branch admin | A tenant owner or designated platform operator provisions the first admin for an existing branch. |
| Operator activation | Use an account-specific, single-use activation link that expires after 24 hours. The Branch Admin shares the link and manages assignments and revocations. |
| Counter assignments | Start with one active counter assignment per operator. Allow multiple operators to share a counter across shifts. |
| Service prefixes | Require unique prefixes within a branch and allow reuse across branches. |

## Work sequence

| Stage | Owner | Work and review evidence |
| --- | --- | --- |
| Refine and design | Product Analyst and UX Designer | Confirm permission matrix for ANT-06 and ANT-09. Review the login, service, counter, operator, and QR flows against ANT-07 to ANT-10. |
| Implement access | Backend Engineer | For approved ANT-06 and ANT-09 work, provide tested authentication, branch and counter scope, and revocation behavior. |
| Implement configuration | Backend Engineer and Frontend Engineer | For ANT-07 and ANT-08, provide scoped APIs and admin screens that persist services and counters. Wire operator access after the API contract is ready. |
| Verify integrated branch | QA/Security | Run ANT-10, including cross-branch denial, unassigned counter denial, and the Teller QR journey. Attach results to the PR. |
| Prepare delivery | Orchestrator and DevOps Engineer | Publish one sprint PR and verify its Vercel preview. Plan the hosted pilot for separate approval. |

## Review cadence

Each weekly review uses the current backlog on `main`, open PRs, and the latest relevant merge or check results. Separate verified progress from proposals. When a PR was merged into a feature branch, verify which changes actually reached `main`.

The summary includes a sprint goal, ready items and owners, blockers, decisions that need approval, and links to the sprint PR and preview. Implementation begins on approved work. The Product Owner reviews the sprint as a single delivery and approves scope changes, the merge, paid services, and production exposure as applicable.

## Agent coordination

The scheduled Orchestrator checks the sprint state and assigns the next eligible stage. Each handoff records the backlog ID, base revision, owner, agreed output, and acceptance checks.

| Handoff | Ready when | Review evidence |
| --- | --- | --- |
| `product-analyst` → `ux-designer` | A backlog item has a proposed user outcome. | The Analyst supplies acceptance criteria and open decisions. The Designer supplies the user flow and interaction states. |
| `ux-designer` → `backend-engineer` and `frontend-engineer` | The Product Owner approves the scope, and the API contract and design are clear enough to divide the work. | The engineers work on agreed files and return changes, test results, and any contract changes. |
| Engineers → `qa-security` and `devops-engineer` | A branch has reviewable changes. | QA verifies acceptance and scope isolation. DevOps verifies build and preview readiness where applicable. |
| Specialists → `orchestrator` → Product Owner | The required checks are available or a blocker needs a decision. | One review summary links each agent’s output, shows failures and gaps, and identifies the draft PR. |

Track each item as **Proposed → Ready → In progress → In review → Done**. Use **Blocked** when a dependency or decision prevents progress. Mark Done only when the target branch contains the expected change and its checks pass. Resume an existing item and PR on the next run before starting duplicate work. Approval to implement is separate from approval to merge or deploy.
