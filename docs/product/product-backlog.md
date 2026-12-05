# Product backlog template

This ordering is proposed. The Product Owner confirms priority and sprint commitments.

| ID | Outcome | Acceptance signal | Dependency |
| --- | --- | --- | --- |
| ANT-01 | Select a pilot workflow and prototype acceptance criteria. | Proposed branch journey, dispatch examples, and exit conditions are ready for review. | Pilot stakeholder availability |
| ANT-02 | Prototype QR entry, operator call and completion, and queue status with mock adapters. | Stakeholders can review the journey in a GitHub-connected Vercel preview. | ANT-01 and Product Owner prototype authorization |
| ANT-03 | Implement one-stage service queues and counter dispatch. | CS and Teller issue separate prefixes. Concurrent dispatch assigns each ticket once and publishes the destination. | Approved prototype and service queue rules |
| ANT-04 | Connect customer, operator, and display screens to the backend for local validation. | Separate browser profiles see the same Teller ticket and destination through the local API. | ANT-03 |
| ANT-05 | Open the integrated frontend for a hosted pilot. | Operator identity and branch permissions are reviewed, and authorized clients on separate devices can use the pilot. | ANT-04, approved identity and hosting |

For each item record status, priority, owner, requirement and design links, acceptance examples, dependencies, and estimate if useful. Reconcile remaining MVP capabilities before launch planning.
