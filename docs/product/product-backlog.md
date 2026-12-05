# Product backlog

This ordering is proposed. The Product Owner confirms priority and sprint commitments.

| ID | Outcome | Acceptance signal | Dependency |
| --- | --- | --- | --- |
| ANT-01 | Select a pilot workflow and prototype acceptance criteria. | Proposed branch journey, dispatch examples, and exit conditions are ready for review. | Pilot stakeholder availability |
| ANT-02 | Prototype QR entry, operator call and completion, and queue status with mock adapters. | Stakeholders can review the journey in a GitHub-connected Vercel preview. | ANT-01 and Product Owner prototype authorization |
| ANT-03 | Implement one-stage service queues and counter dispatch. | CS and Teller issue separate prefixes. Concurrent dispatch assigns each ticket once and publishes the destination. | Approved prototype and service queue rules |
| ANT-04 | Connect customer, operator, and display screens to the backend. | Teller flow passed locally in separate browser profiles. [PR #4](https://github.com/MohammadAdi/antree/pull/4) merged into the backend branch. The changes are under integration review for `main`. | ANT-03 |
| ANT-05 | Open the integrated frontend for a hosted pilot. | Authorized staff and customers on separate devices can use the hosted pilot. | ANT-04, ANT-10, and approved operator identity and hosting |

For each item record status, priority, owner, requirement and design links, acceptance examples, dependencies, and estimate if useful. Reconcile remaining MVP capabilities before launch planning.

## Proposed sprint · Branch Admin

See the [Branch Admin sprint plan](../sprints/branch-admin.md) for review decisions, owners, and delivery order.

**Goal** A Branch Admin can configure an existing branch and give an operator access. The operator can run its service queue without a developer editing the database.

[BR-002 and BR-006 to BR-008](../business/business-rules.md) define the approved queue behavior. The proposed sprint priority is P0 for ANT-06 through ANT-10, pending Product Owner approval.

| ID | Outcome | Acceptance criteria | Dependency |
| --- | --- | --- | --- |
| ANT-06 | Sign in and access one authorized branch. | An initial Branch Admin can enter via the approved setup flow. Staff can sign in and out. The server rejects anonymous staff requests, operator requests to admin endpoints, and requests for another tenant or branch. | Approved role matrix, identity, and first-admin setup |
| ANT-07 | Configure service queues. | The Branch Admin creates and lists Customer Service with prefix A and Teller with prefix B in their branch. A duplicate prefix in the same branch is rejected. Another branch can reuse the prefix. | ANT-06 |
| ANT-08 | Configure counters and service assignments. | The Branch Admin creates and lists counters and assigns each to a service in the same branch. Two counters can share a service. The server rejects an assignment to a service outside the branch. | ANT-07 |
| ANT-09 | Grant and revoke operator access. | The Branch Admin can grant and revoke an operator's branch and counter access. A signed-in operator can call and complete tickets only at the assigned counter. After revocation, the API rejects further privileged actions. Credentials are excluded from admin responses and logs. | ANT-06, ANT-08, approved operator setup |
| ANT-10 | Verify the complete local branch setup. | On a fresh branch, an admin sets up CS and Teller through the UI. A customer scans the branch QR without an account, chooses Teller, and receives B-001. The assigned operator calls it. The customer and display show Loket Teller. Verify a separate A series, distinct calls from concurrent eligible counters, and isolation across two branches and two tenants. | ANT-04 integrated into `main` and ANT-06 through ANT-09 |

**Proposed boundaries** Use one existing branch, a one-stage queue, and manual dispatch. Start with create and list for services and counters, plus grant and revoke for operator access. Tenant self-registration, broad configuration edits, workflow authoring, and hosted deployment can be planned separately.

**Decisions before implementation**

- Product Owner and Backend Engineer confirm who provisions the first Branch Admin, how operators activate accounts, and whether one operator can be assigned to more than one counter during the pilot.
- Product Owner approves the branch role matrix and prefix uniqueness rule. QA verifies access through the API as well as the UI.
- Backend Engineer proposes an identity and session approach with revocation. The hosted pilot stays in ANT-05 until identity, hosting, and any costs are approved.
