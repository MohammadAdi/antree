# Sprint 2 · Tenant identity and ticket experience

**Status** Groomed backlog for Product Owner review. The interactive prototype is available. This sprint covers the digital ticket. Physical printer integration and verification are deferred.

**Baseline** Sprint 1 and its demo service-selection follow-up are merged. [Branch Admin](https://github.com/MohammadAdi/antree/pull/10) · [Service selection](https://github.com/MohammadAdi/antree/pull/11)

## Goal

A customer can recognise the correct business and branch, take a ticket with one tap, and see their number even when the kiosk printer is unavailable. The hosted pilot remains follow-on work under [ANT-05](../product/product-backlog.md).

## Ordered backlog

Priorities are proposed. P0 covers the core sprint outcome. Printer backlog items remain recorded as deferred. Owner columns identify accountable roles for the work.

| ID | Priority | Outcome | Owner | Status and dependency |
| --- | --- | --- | --- | --- |
| ANT-11 | P0 | Role-aware Dashboard and responsive navigation | Frontend + Senior UI/UX | Demo available. Integrate with verified staff scope from ANT-12. |
| ANT-12 | P0 | Persist Company and branch profiles, including Owner-only branch creation | Backend + Frontend | Demo available. Confirm first Owner provisioning and first Branch Admin assignment. |
| ANT-13 | P0 | Brand both public pages with the correct Company and branch | Frontend + Backend | Demo available. Depends on ANT-12 public profile contract. |
| ANT-14 | P0 | Issue a digital ticket in one tap and track it via QR | Frontend + Backend | Demo available. Depends on ANT-13 and existing queue issuance and tracking. |
| ANT-17 | P0 | Show Owner analytics by branch and period | Product Analyst + Backend + Frontend | Simulated metrics available. Production values depend on reporting time zone, scoped API, and completion timestamp. |
| ANT-15 | Deferred | Validate a thermal printer and kiosk setup | DevOps + QA | Skipped for Sprint 2. Revisit kiosk OS, printer model, connection, and paper width when printing is prioritized. |
| ANT-16 | Deferred | Print or reprint the same ticket without a browser dialog | Frontend + QA | Skipped for Sprint 2. The existing simulated control is outside this sprint’s acceptance. |
| ANT-18 | P0 | Verify the integrated Sprint 2 journeys | QA + Orchestrator | Browser prototype checks passed on affected flows. Requires API and database evidence before implementation is accepted. Printer hardware evidence is outside Sprint 2. |

### Acceptance criteria

- **ANT-11.** Staff enter through the shared Dashboard. Owner sees Company settings, branch management, and analytics without live queue actions. Branch Admin sees the assigned branch. Desktop sidebar expands and collapses. The phone header aligns Company identity left and Menu right. Verify keyboard navigation, focus restoration, long names, and the loading, success, and failure states for affected actions.
- **ANT-12.** The Owner manages Company identity, contact, logo and theme, and adds branches in their own Company. Branch Admin edits only the assigned branch. Branch profiles support name, location, contact and optional operating hours. Verify persistence across reload or sign-in. Reject anonymous and cross-Company writes server-side.
- **ANT-13.** The correct Company name, optional logo, branch name, and theme appear on both public pages without staff sign-in. Invalid branch links show an unavailable state. Test two Companies and the absence of private profile fields.
- **ANT-14.** A service card issues one ticket with one action. One-service branches show one direct action. Repeated taps and retries preserve one ticket. The receipt shows Company, branch, service, a large number, tracking QR, original weekday and date, then time on a new line. Calls update the destination on the ticket and wallboard.
- **ANT-17.** Branch and date filters scope all Owner metrics, including issued tickets, completed tickets, mean wait and P90. Count each ticket ID once, show zero dates, display sample sizes, and distinguish preview fixtures from API evidence. Completion in the reporting period uses its completion timestamp. Define the reporting time zone before comparing branches. Do not expose individual ticket or operator activity in Owner analytics.
- **ANT-15 (deferred).** When scheduled, verify supported hardware can detect printer readiness, print directly, and recover from disconnection. Record the exact device and installation assumptions before accepting the physical path.
- **ANT-16 (deferred).** When scheduled, check the printer asynchronously. An unavailable printer displays **Printer tidak terhubung** without blocking ticket issuance. Explicit print and reprint use the same ticket and original arrival time. A failed print leaves the ticket usable. No browser print dialog on supported hardware.
- **ANT-18.** Demonstrate profile persistence and scope isolation across two Companies. Exercise mobile registration, tracking, operator call, wallboard, and analytics against the real API. Record positive, negative, regression and end-to-end results separately from prototype and hardware evidence.

Complete the scoped data and staff identity contract before connecting public branding or operational analytics. The hosted pilot ANT-05 follows the Sprint 2 foundation and its own hosting approval.

## Design review

Review the [product flows and wireframes](../design/sprint-2-tenant-wireframes.md), [Owner review criteria](../design/sprint-2-owner-feedback.md), and [UI and UX standards](../design/ui-ux-standards.md) on the prototype branch. [Interactive prototype](https://antree-git-prototype-sprint-2-adi-s-pro.vercel.app/)

## QA review

| Category | Minimum evidence |
| --- | --- |
| Positive | Tenant and branch updates persist and appear on both public pages. Separate services keep their respective ticket prefixes. |
| Negative | Owners cannot manage another tenant or add branches to it. Branch Admins, Operators, and anonymous visitors cannot add branches or change tenant settings. Invalid links show an unavailable state. With no printer connected, digital ticket issuance succeeds and one issued ticket is recorded. |
| Regression | One-service direct registration, role-based staff access, manual dispatch, ticket status, and realtime wallboard continue working. |
| End-to-end | Save profiles for two tenants, open each tenant’s links, issue a Teller ticket, call it, and check both customer and wallboard. Verify that the issued ticket appears once in analytics even when no printer is connected. |

Report browser-preview and PostgreSQL/API evidence separately. Mark physical printer checks **Skipped — out of scope**. A printer-disconnected notice is expected. Record a defect only if printer absence prevents digital issuance or recording. [Definition of Done](../engineering/definition-of-done.md)

## Decisions for review

1. **Owner and branch permissions.** Confirmed: the Owner manages their tenant profile and theme and adds branches within that tenant. Branch Admin manages their assigned branch. The current roles are Branch Admin and Operator. Confirm first-Owner provisioning and how a newly added branch receives its initial Branch Admin before implementation.
2. **Theme and profile defaults.** Proposed: start with accessible theme presets and a default, an optional logo, and the branch’s local time zone for public ticket timestamps. Decide whether a reprint retains past business, branch, and service labels after a profile change. Confirm how the logo and branch time zone are supplied before implementation.
3. **Deferred printer setup.** When printing is prioritized, confirm the kiosk device and OS, printer model, connection type, and paper width. Select a supported local print integration for that setup and validate the format on hardware. The browser alone cannot reliably discover arbitrary installed printers or print silently on public devices.

Keep implementation within the existing approval gates. Use one review package for the sprint. A production release remains a separate approval.
