# Product backlog

This ordering is proposed. The Product Owner confirms priority and sprint commitments.

| ID | Outcome | Acceptance signal | Dependency |
| --- | --- | --- | --- |
| ANT-01 | Select a pilot workflow and prototype acceptance criteria. | Proposed branch journey, dispatch examples, and exit conditions are ready for review. | Pilot stakeholder availability |
| ANT-02 | Prototype QR entry, operator call and completion, and queue status with mock adapters. | Stakeholders can review the journey in a GitHub-connected Vercel preview. | ANT-01 and Product Owner prototype authorization |
| ANT-03 | Implement one-stage service queues and counter dispatch. | CS and Teller issue separate prefixes. Concurrent dispatch assigns each ticket once and publishes the destination. | Approved prototype and service queue rules |
| ANT-04 | Connect customer, operator, and display screens to the backend. | The Teller flow passed locally in separate browser profiles. The queue integration merged to `main` in [PR #8](https://github.com/MohammadAdi/antree/pull/8). | ANT-03 |
| ANT-05 | Open the integrated frontend for a hosted pilot. | Authorized staff and customers on separate devices can use the hosted pilot. | ANT-04, ANT-10, Sprint 2 foundation acceptance, and approved operator identity and hosting |

For each item record status, priority, owner, requirement and design links, acceptance examples, dependencies, and estimate if useful. Reconcile remaining MVP capabilities before launch planning.

## Branch Admin sprint

See the [Branch Admin sprint plan](../sprints/branch-admin.md) for review decisions, owners, and delivery order.

**Goal** A Branch Admin can configure an existing branch and give an operator access. The operator can run its service queue without a developer editing the database.

[BR-002 and BR-006 to BR-008](../business/business-rules.md) define the approved queue behavior. ANT-06 through ANT-10 are approved P0 work in the [Branch Admin sprint](../sprints/branch-admin.md).

| ID | Outcome | Acceptance criteria | Dependency |
| --- | --- | --- | --- |
| ANT-06 | Sign in and access one authorized branch. | An initial Branch Admin can enter via the approved setup flow. Staff can sign in and out. The server rejects anonymous staff requests, operator requests to admin endpoints, and requests for another tenant or branch. | Approved role matrix, identity, and first-admin setup |
| ANT-07 | Configure service queues. | The Branch Admin creates and lists Customer Service with prefix A and Teller with prefix B in their branch. A duplicate prefix in the same branch is rejected. Another branch can reuse the prefix. | ANT-06 |
| ANT-08 | Configure counters and service assignments. | The Branch Admin creates and lists counters and assigns each to a service in the same branch. Two counters can share a service. The server rejects an assignment to a service outside the branch. | ANT-07 |
| ANT-09 | Grant and revoke operator access. | The Branch Admin can grant and revoke an operator's branch and counter access. A signed-in operator can call and complete tickets only at the assigned counter. After revocation, the API rejects further privileged actions. The single-use activation link is returned when creating the invitation. Passwords and token digests stay out of admin responses and logs. | ANT-06, ANT-08, approved operator setup |
| ANT-10 | Verify the complete local branch setup. | On a fresh branch, an admin sets up CS and Teller through the UI. A customer scans the branch QR without an account, chooses Teller, and receives B-001. The assigned operator calls it. The customer and display show Loket Teller. Verify a separate A series, distinct calls from concurrent eligible counters, and isolation across two branches and two tenants. | ANT-04 integrated into `main` and ANT-06 through ANT-09 |

**Sprint boundaries** Use one existing branch, a one-stage queue, and manual dispatch. Start with create and list for services and counters, plus grant and revoke for operator access. Tenant self-registration, broad configuration edits, workflow authoring, and hosted deployment can be planned separately.

The [sprint plan](../sprints/branch-admin.md) records branch provisioning and operator activation decisions. The hosted pilot stays in ANT-05 until identity, hosting, and any costs are approved.

## Sprint 2 · Company, branch, and ticket experience

The [groomed Sprint 2 backlog](../sprints/sprint-2-tenant-foundation.md#ordered-backlog) tracks ANT-11 through ANT-18 with priorities, accountable roles, dependencies, and acceptance criteria. Review the [design and prototype evidence](../sprints/sprint-2-tenant-foundation.md#design-review) before approving production implementation.

## Sprint 3 · Branch operations and hosted pilot

The [groomed Sprint 3 proposal](../sprints/sprint-3-branch-pilot.md) links ANT-05 and proposed ANT-19 through ANT-22 to the branch dashboard, daily trends, QA automation, and demo navigation. Product Owner review is pending.
