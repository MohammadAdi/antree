# Development and deployment strategy

## Confirmed phase gates

| Phase | Entry | Work and review |
| --- | --- | --- |
| Initialization | Project foundation brief | Prepare documentation and review changes. Application source, framework scaffolding, service configuration, and infrastructure provisioning are outside this phase. |
| Frontend prototype | Product Owner authorizes prototype work | Build a Next.js App Router prototype with TypeScript, Tailwind CSS, synthetic data, and mock API adapters. Use GitHub-connected Vercel previews to validate business flows and UX. |
| Backend implementation | Product Owner approves the frontend prototype and business requirements | Implement the independent .NET 10 controller API, PostgreSQL persistence, and SignalR updates. Integrate real adapters against agreed contracts. |

## Frontend prototype

- Start with a proposed pilot that covers mobile QR check-in and tracking, operator call and completion, and a queue display. Demonstrate loading, error, empty, and disconnected states with synthetic fixtures. Gather feedback and record open business rules in the requirements and backlog.
- Define TypeScript interfaces for queue queries, commands, and status updates at the application boundary. Inject or select an implementation outside UI components. Have mock and later HTTP and SignalR adapters expose the same application-facing behavior. Use mock lifecycle behavior for demonstrations and keep production state transitions, authorization, and persistence in .NET.
- After prototype authorization and once a deployable frontend branch exists, connect the Antree GitHub repository to Vercel with repository-scoped access. Set the frontend root to the agreed project directory and verify a PR update triggers a fresh preview. Share only synthetic data. Confirm the account and applicable plan are suitable for the project before enabling previews, and obtain approval before incurring charges.
- Show loading state on pending API reads and actions. While an action is pending, prevent duplicate submissions. Announce the final success or failure with accessible feedback. Use a toast for completed actions and keep actionable field and read errors inline. Keep entered data available for retry. Simulate these states in prototypes.
- Keep Vercel-specific configuration at the deployment boundary. Use standard Node.js build and start behavior, document environment inputs, and keep the application compatible with Docker-based deployment. Initial prototyping calls for no VPS.

## Grooming and design review

1. The Product Analyst updates the groomed stories, user flows, acceptance criteria, and unresolved decisions.
2. The Senior UI/UX Designer uses those flows to create wireframes for affected screens, covering relevant mobile or desktop layouts and loading, empty, and error states. Apply the [UI and UX standards](../design/ui-ux-standards.md).
3. The orchestrator checks the flow and wireframes together, then pushes one review package to the sprint's prototype branch using `prototype/<sprint>`. Link the design artifacts from the same sprint PR so reviewers can trace each screen to the backlog.
4. Record Product Owner feedback and revisions on that branch. Begin implementation after the applicable scope and design approvals are recorded.

## Sprint delivery

The orchestrator coordinates approved backlog items on a shared sprint branch, runs the integrated checks, and presents one GitHub PR and one Vercel preview for that sprint. Group local changes before pushing the tested bundle. Keep follow-up fixes on the same branch and PR. Report results and any decisions the Product Owner needs to make in one sprint summary.

Production releases require separate sprint-level approval. When Vercel's production branch is the PR target, treat the merge as a production deployment trigger.

## Backend and production delivery

Review the application-facing contract against approved business rules before replacing mock adapters. The .NET API owns tenant and branch authorization, queue invariants, and PostgreSQL transactions. SignalR broadcasts scoped committed updates, and the frontend recovers from disconnections through authorized snapshots. Backend use cases remain independent of Next.js and Vercel.

Docker Compose, GitHub Actions, and low-cost production hosting are later delivery work. The recurring initial infrastructure budget remains below IDR 500,000/month. Paid infrastructure and production provisioning require approval.
