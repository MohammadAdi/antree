# Sprint 3 · Branch operations and hosted pilot

**Status** Groomed proposal for Product Owner review.

**Sprint goal** Give a Branch Admin one view of the assigned branch's services and prove the complete queue journey on separate devices in one hosted pilot branch.

**Baseline** Sprint 2 was accepted. The public frontend demo is live. PostgreSQL persistence and queue operations passed local integration checks. [Sprint 2 QA](sprint-2-tenant-foundation.md#qa-execution)

## Confirmed constraints

- The Company has three staff roles. The Owner manages Company settings and monitors aggregate activity. The Branch Admin manages and monitors the assigned branch. The Operator calls and completes tickets at the assigned counter for its service.
- Customers and the queue display use branch-specific public links without signing in. Customer ticket tracking is scoped to the issued ticket.
- Dispatch in this pilot is manual. **Selesaikan** completes the active ticket. The Operator initiates the next call separately.
- The initial recurring infrastructure budget must stay below IDR 500,000 per month. Hosting and any paid resources require approval. Present one release package for the sprint.
- The pilot uses the existing single-stage queue. Physical printing remains deferred. Voice announcements and automatic dispatch are outside this sprint proposal.

## Groomed backlog

| ID | Priority | Proposed outcome | Accountable roles | Release condition or dependency |
| --- | --- | --- | --- | --- |
| ANT-19 | P0 | Branch Admin can monitor all services and filter to one service | Product Analyst, Backend, Frontend | Assigned branch authorization and scoped queue snapshots |
| ANT-20 | P0 | Branch Admin can see daily issued and completed trends by service and date | Product Analyst, Backend, Frontend | ANT-19 service scope and event timestamps |
| ANT-21 | P0 | Sprint regressions run automatically in GitHub Actions | QA, DevOps | Isolated PostgreSQL, synthetic fixtures, and Chromium |
| ANT-05 | P0 | One Company and branch complete the hosted queue journey across devices | DevOps, Backend, Frontend, QA | Product Owner approval of pilot branch, staff access, topology, and cost |
| ANT-22 | P1 | Demo entry labels distinguish staff roles and the wallboard clearly indicates a call | Senior UI/UX, Frontend, QA | Product Owner review of the wireframes |

### ANT-19 · Live operations

- The default **Semua layanan** includes each configured service visible in the branch catalog. Show zero counts for a service with no activity. Selecting a service changes the headline totals, service rows, and daily trend scope.
- **Menunggu** counts tickets currently waiting. **Dipanggil** counts active called tickets. **Selesai hari ini** counts distinct tickets whose completion occurred during today's calendar date in the branch time zone. For example, a ticket still waiting from yesterday stays in **Menunggu**.
- The dashboard is read-only for dispatch. Verify branch scope on the server for reads and subscriptions. During reconnect, label the last visible values as stale and recover from a fresh branch snapshot.

### ANT-20 · Daily trend

- Propose **7 hari terakhir** as the initial period. Date filters change the daily trend only. Use the selected service and the branch's local time zone.
- Bucket **Tiket diterbitkan** by issue time and **Tiket selesai** by completion time. Count each ticket once per series, include zero-value days, and use the same filter in the chart and its accessible data view.
- A ticket issued Monday and completed Tuesday contributes one issued ticket on Monday and one completed ticket on Tuesday. Invalid date ranges show a validation message and preserve the last valid selection.

### ANT-21 · QA automation

- Run Sprint 1 regression, Sprint 2 API and browser smoke, and Sprint 3 scenarios in pull request checks. Start from disposable synthetic data, using a PostgreSQL service and a Chromium runner with the application API.
- Record the tested commit and failed checks. Require the passing suite for the sprint release. [QA matrix](sprint-3-qa-plan.md)

### ANT-05 · Hosted pilot

- Use one approved Company and one branch with two services such as Customer Service and Teller. Provision one Owner, one assigned Branch Admin, and at least one assigned Operator. Retain the existing operator invitation and activation flow.
- Open the Operator workspace directly after sign-in. It shows the greeting, assigned counter, and **Pengaturan**, followed by ticket actions and the queue list for that service. Keep the pilot's single assignment preselected. A selectable counter list, if used later, may show only authorized assignments.
- From a phone, open the public branch QR and choose Teller. From a separate device, the assigned Operator selects **Panggil berikutnya**. The ticket tracking page and wallboard show the same number and destination. The Operator selects **Selesaikan**, then may call another ticket manually.
- Verify that the Branch Admin sees the statuses change and the Owner's analytics count the ticket once. After a clean browser session, signed-in staff still see the saved configuration and the same persisted analytics. A customer can reopen the saved tracking link in another browser.
- Review the hosting estimate, HTTPS, allowed origins, datastore access, migration procedure, and backup/restore evidence on a disposable staging database before opening the pilot.

### ANT-22 · Clear demo and wallboard affordances

- Label demo links **Owner Demo** and **Admin Cabang Demo**. Each opens its own role entry.
- On the public **Layar Antrean**, show **Sedang dipanggil**, number, and counter destination. Remove the decorative speaker icon while audio is unavailable.

## Role and queue flow

```mermaid
flowchart LR
    A["Branch Admin configures services and counters"] --> O["Assigned Operator opens counter"]
    A --> D["Branch Admin monitors all services"]
    C["Customer opens branch QR"] --> T["Customer selects Teller and receives ticket"]
    T --> Q["Teller ticket waits"]
    Q --> P["Operator calls next"]
    O --> P
    P --> L["Wallboard and ticket tracking show number and counter"]
    P --> S["Operator completes ticket"]
    S --> D
    S --> R["Owner sees aggregate analytics"]
    S --> O
```

## Pending Product Owner decisions

| Decision | Owner | Needed before |
| --- | --- | --- |
| Confirm Sprint 3 scope and Dashboard wireframes | Product Owner | Dashboard prototype and implementation |
| Select the Company, branch, pilot staff, and trial window | Product Owner | Hosted pilot setup |
| Approve hosting topology, monthly cost, and the staff access setup | Product Owner and DevOps | Provisioning |
| Approve the tested sprint release | Product Owner | Production release |

[Desktop and mobile wireframes](../design/sprint-3-branch-wireframes.md) · [QA test plan](sprint-3-qa-plan.md)
