# Definition of Done

For each item record the owner, acceptance link, reviewer, evidence, and exceptions that need approval.

- [ ] The change fits approved scope and meets acceptance criteria.
- [ ] The diff is focused, peer-reviewed, and preserves existing behavior outside the approved change.
- [ ] Relevant checks pass and are reported. For application changes cover domain behavior, persistence and concurrency, isolation, and affected journeys as applicable.
- [ ] Authorization, data handling, secret exposure, and observability are reviewed for the affected boundaries.
- [ ] UI changes meet the [design standards](../design/ui-ux-standards.md), with responsive and accessible state evidence for the affected journeys.
- [ ] Documentation, diagrams, API contracts, and decision records reflect approved changes.
- [ ] Operational impact is understood. For deployment or data changes, record recoverability, cost, and the approval required.
- [ ] The PR identifies pending approvals and verification gaps. For foundation changes, validate Markdown links, file layouts, and agent and skill metadata.
