# Sprint 2 · Tenant identity and ticket experience

**Status** Implementation and local verification complete. The sprint is ready for Product Owner review. Physical printing is deferred.

**Baseline** Sprint 1 and its demo service-selection follow-up are merged. [Branch Admin](https://github.com/MohammadAdi/antree/pull/10) · [Service selection](https://github.com/MohammadAdi/antree/pull/11)

## Goal

A customer can recognise the correct business and branch, take a ticket with one tap, and see their number even when the kiosk printer is unavailable. The hosted pilot remains follow-on work under [ANT-05](../product/product-backlog.md).

## Ordered backlog

Priorities are proposed. P0 covers the core sprint outcome. Printer backlog items remain recorded as deferred. Owner columns identify accountable roles for the work.

| ID | Priority | Outcome | Owner | Status and dependency |
| --- | --- | --- | --- | --- |
| ANT-11 | P0 | Role-aware Dashboard and responsive navigation | Frontend + Senior UI/UX | Integrated with verified staff sessions. |
| ANT-12 | P0 | Persist Company and branch profiles, including Owner-only branch creation | Backend + Frontend | Persisted in PostgreSQL. Initial staff provisioning uses the trusted API CLI. |
| ANT-13 | P0 | Brand both public pages with the correct Company and branch | Frontend + Backend | Public identity available for both scoped branch routes. |
| ANT-14 | P0 | Issue a digital ticket in one tap and track it via QR | Frontend + Backend | Digital receipt and branch-scoped QR tracking verified locally. |
| ANT-17 | P0 | Show Owner analytics by branch and period | Product Analyst + Backend + Frontend | Scoped database metrics verified locally. Preview uses labeled fixtures. |
| ANT-15 | Deferred | Validate a thermal printer and kiosk setup | DevOps + QA | Skipped for Sprint 2. Revisit kiosk OS, printer model, connection, and paper width when printing is prioritized. |
| ANT-16 | Deferred | Print or reprint the same ticket without a browser dialog | Frontend + QA | Skipped for Sprint 2. The sprint delivers a digital ticket. |
| ANT-18 | P0 | Verify the integrated Sprint 2 journeys | QA + Orchestrator | Sprint 1 regression and Sprint 2 API and browser smoke checks passed locally. |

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

Report browser-preview and PostgreSQL/API evidence separately. Mark physical printer checks **Skipped — out of scope**. Record a defect if printer absence prevents digital issuance or recording. [Definition of Done](../engineering/definition-of-done.md)

## Decisions for review

1. **Owner and branch permissions.** Owner manages their Company profile, theme and branches. Branch Admin manages their assigned branch. Trusted CLI commands provision the first Owner and Branch Admin for the local pilot.
2. **Theme and profile defaults.** The local pilot supports three theme presets and an optional HTTPS image URL. Ticket arrival and reporting use branch local time, with Asia/Jakarta for migrated branches. Logo hosting and historical branding on reprints remain future decisions.
3. **Deferred printer setup.** When printing is prioritized, confirm the kiosk device and OS, printer model, connection type, and paper width. Select a supported local print integration for that setup and validate the format on hardware. The browser alone cannot reliably discover arbitrary installed printers or print silently on public devices.

Keep implementation within the existing approval gates. Use one review package for the sprint. A production release remains a separate approval.


## QA execution

All executed checks used synthetic fixtures. The integration suites modify the local database. Follow the setup in the [API readme](../../src/backend/README.md).

| Priority | Case | Preconditions and steps | Expected result | Status |
| --- | --- | --- | --- | --- |
| P0 | Sprint 1 Branch Admin and operator regression | Load the three fixture branches. Provision two Branch Admins. Run `tests/backend/branch_admin.py`. | Branch-only configuration, activation, dispatch, completion, and revocation work. Cross-scope requests are rejected. | Pass |
| P0 | Sprint 2 profiles and scope | Provision two Owners. Run `tests/backend/company_profiles.py` after Branch Admin regression. | Saved Company and branch settings persist. Isolated Owners, Branch Admins, and anonymous users receive the expected access. Public responses expose only identity fields. | Pass |
| P0 | Analytics filters, empty state and recovery | Run the API and browser suites. Switch branch and dates. Include an empty period, an invalid range and a temporary failed response. | KPI values reconcile with trends and branch totals. Empty wait statistics are null. The UI reports loading, shows the failed read, and recovers on retry. | Pass |
| P0 | Ticket and live display | Run `tests/frontend/sprint_2_smoke.mjs` with API mode and Chromium. Issue Teller, open the receipt QR in a new browser profile, then call and complete from the assigned counter. | The receipt preserves the arrival time and queue prefix. Tracking and wallboard update through SignalR. Retrying issuance with the same request ID counts one ticket. | Pass |
| P1 | Responsive navigation and simulation | Run the browser suite at 1280 and 360 pixels. Check collapsed sidebar, mobile menu, Company save, one-service layout and the simulation label. | Navigation matches the viewport, key views fit the mobile width, and only the prototype is labeled as simulated. | Pass |
| Deferred | Thermal printer | Test with the selected hardware when the printer backlog is scheduled. | Readiness, direct printing, retries and reprint verified on hardware. | Skipped |

The browser smoke test expects the same local fixtures and API mode. Use an installed Playwright package and Chromium, or set `ANTREE_PLAYWRIGHT_MODULE` and `ANTREE_CHROMIUM_EXECUTABLE` to an existing harness. Set `ANTREE_STAFF_TEST_PASSWORD` for the synthetic accounts. The default frontend URL is `http://127.0.0.1:3022`. Use `ANTREE_FRONTEND_TEST_URL` to change the loopback address.
