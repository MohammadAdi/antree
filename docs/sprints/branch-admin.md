# Branch Admin sprint

## Review summary

**Status** Proposed for Product Owner approval. The Product Owner can approve the scope as a group and call out individual exceptions.

**Goal** An admin of an existing branch configures services and counters, gives an operator access, and verifies the public QR flow. Complete the pilot scenario with a Teller ticket that reaches the assigned counter and appears on the public display.

**Scope** ANT-06 through ANT-10 in the [product backlog](../product/product-backlog.md). The integration from [PR #4](https://github.com/MohammadAdi/antree/pull/4) needs a path into `main` before ANT-10. The hosted pilot remains ANT-05.

## Proposed Product Owner decisions

| Decision | Suggested pilot default |
| --- | --- |
| First branch admin | A tenant owner or designated platform operator provisions the first admin for an existing branch. |
| Operator activation | Use an account-specific, single-use activation link with expiration. The Branch Admin manages assignments and revocations. |
| Counter assignments | Start with one active counter assignment per operator. Allow multiple operators to share a counter across shifts. |
| Service prefixes | Require unique prefixes within a branch and allow reuse across branches. |

## Work sequence

| Stage | Owner | Work and review evidence |
| --- | --- | --- |
| Refine and design | Product Analyst and UX Designer | Confirm permission matrix for ANT-06 and ANT-09. Review the login, service, counter, operator, and QR flows against ANT-07 to ANT-10. |
| Implement access | Backend Engineer | For approved ANT-06 and ANT-09 work, provide tested authentication, branch and counter scope, and revocation behavior. |
| Implement configuration | Backend Engineer and Frontend Engineer | For ANT-07 and ANT-08, provide scoped APIs and admin screens that persist services and counters. Wire operator access after the API contract is ready. |
| Verify integrated branch | QA/Security | Run ANT-10, including cross-branch denial, unassigned counter denial, and the Teller QR journey. Attach results to the PR. |
| Prepare delivery | Orchestrator and DevOps Engineer | Confirm each PR targets the intended branch and has review evidence. Plan any later hosted pilot for separate approval. |

## Review cadence

Each weekly review uses the current backlog on `main`, open PRs, and the latest relevant merge or check results. Separate verified progress from proposals. When a PR was merged into a feature branch, verify which changes actually reached `main`.

The summary includes a sprint goal, ready items and owners, blockers, decisions that need approval, and links to reviewable PRs. Implementation begins on approved work. The Product Owner reviews scope changes, PR merges, paid services, and production exposure.
