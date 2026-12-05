# Business rules

| ID | Status | Rule or decision | Owner | Acceptance example |
| --- | --- | --- | --- | --- |
| BR-001 | Confirmed | Every industry uses the unified queue engine. | Product Owner | One-stage and sequential workflows use the same operations. |
| BR-002 | Confirmed | Support multiple tenants and branches. | Product Owner | Ticket operations respect branch and tenant boundaries. |
| BR-003 | Proposed | A ticket is dispatchable at one current stage. Final completion closes the ticket. | Product Owner | An attempted stage skip leaves the current stage intact. |
| BR-004 | Pending | Define numbering, reset period, and branch timezone. | Product Owner | Supply examples across the business-day boundary. |
| BR-005 | Pending | Define priorities, no-show, recall, cancellation, and automatic dispatch triggers. | Product Owner | Supply competing-ticket and operator override examples. |
| BR-006 | Confirmed | A branch has separate queues per service. Each service has a configurable ticket prefix. | Product Owner | CS issues A-001 and Teller issues B-001. A clinic can configure separate General Practice and Dental queues. |
| BR-007 | Confirmed | A branch assigns counters or rooms to services. Several counters can share one queue. A customer chooses the service if there are several, and sees the assigned destination when called. | Product Owner | Two CS counters call from the A queue. The Teller counter calls from the B queue. |
| BR-008 | Confirmed for the pilot | Manual dispatch calls the oldest waiting ticket for the assigned service. Each active call belongs to exactly one counter. | Product Owner | Two eligible counters making simultaneous calls receive different tickets. |

For new rules record ID, status, actor, scope, trigger, expected outcome, exceptions, owner, source, and linked tests.
