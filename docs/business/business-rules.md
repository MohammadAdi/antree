# Business rules

| ID | Status | Rule or decision | Owner | Acceptance example |
| --- | --- | --- | --- | --- |
| BR-001 | Confirmed | Every industry uses the unified queue engine. | Product Owner | One-stage and sequential workflows use the same operations. |
| BR-002 | Confirmed | Support multiple tenants and branches. | Product Owner | Ticket operations respect branch and tenant boundaries. |
| BR-003 | Proposed | A ticket is dispatchable at one current stage. Final completion closes the ticket. | Product Owner | An attempted stage skip leaves the current stage intact. |
| BR-004 | Pending | Define numbering, reset period, and branch timezone. | Product Owner | Supply examples across the business-day boundary. |
| BR-005 | Pending | Define ordering, priorities, no-show, recall, cancellation, and automatic dispatch triggers. | Product Owner | Supply competing-ticket and operator override examples. |

For new rules record ID, status, actor, scope, trigger, expected outcome, exceptions, owner, source, and linked tests.
