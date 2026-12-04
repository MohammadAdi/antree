# Domain model template

## Proposed model

```mermaid
erDiagram
    TENANT ||--o{ BRANCH : operates
    TENANT ||--o{ MEMBERSHIP : authorizes
    BRANCH ||--o{ WORKFLOW_VERSION : configures
    WORKFLOW_VERSION ||--|{ STAGE : orders
    WORKFLOW_VERSION ||--o{ TICKET : governs
    TICKET ||--o{ STAGE_VISIT : records
    STAGE ||--o{ STAGE_VISIT : receives
```

| Concept | Proposed responsibility |
| --- | --- |
| Tenant, branch, membership | Tenant boundary, branch operating context, and scoped permissions. |
| Template, workflow version, stage | Copyable configuration, a proposed stable definition for in-flight tickets, and an ordered service step. |
| Ticket, stage visit | Customer journey identity and the history of progression through the workflow. |
| Subscription | Tenant-level entitlement and lifecycle policy. Exact behavior is pending. |

For each model record identity, tenant and branch ownership, lifecycle, invariants, transaction boundaries, and business rule references. Document transition tables and what happens under retries, concurrent dispatch, and configuration changes. Exact statuses, ticket numbering, data retention, and contract fields are pending.
