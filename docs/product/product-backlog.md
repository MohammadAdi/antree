# Product backlog template

This ordering is proposed. The Product Owner confirms priority and sprint commitments.

| ID | Outcome | Acceptance signal | Dependency |
| --- | --- | --- | --- |
| ANT-01 | Select a pilot workflow and prototype acceptance criteria. | Proposed branch journey, dispatch examples, and exit conditions are ready for review. | Pilot stakeholder availability |
| ANT-02 | Prototype QR entry, operator call and completion, and queue status with mock adapters. | Stakeholders can review the journey in a GitHub-connected Vercel preview. | ANT-01 and Product Owner prototype authorization |
| ANT-03 | Implement tenant and branch authorization and the first real queue slice. | Scoped reads, writes, and live updates respect authorization. Concurrent dispatch respects assignment rules. | Product Owner approval of frontend prototype and requirements, identity and tenancy decisions |

For each item record status, priority, owner, requirement and design links, acceptance examples, dependencies, and estimate if useful. Reconcile remaining MVP capabilities before launch planning.
