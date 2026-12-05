# Sprint 2 · Tenant identity and ticket experience

**Status** Proposed for Product Owner review

**Baseline** Sprint 1 and its demo service-selection follow-up are merged. [Branch Admin](https://github.com/MohammadAdi/antree/pull/10) · [Service selection](https://github.com/MohammadAdi/antree/pull/11)

## Goal

A customer can recognise the correct business and branch, take a ticket with one tap, and see their number even when the kiosk printer is unavailable. The hosted pilot remains follow-on work under [ANT-05](../product/product-backlog.md).

## Ordered backlog

| Backlog | Deliverable | Acceptance criteria |
| --- | --- | --- |
| ANT-12 (proposed) | Tenant and branch profiles | The Owner manages the public business name, optional logo, and theme for their tenant and adds branches to that tenant. Branch profiles store name and location. Verify persistence after sign-out and reload with the real API. Regular operators cannot edit these settings. Verify permission and tenant isolation server-side, using the role boundaries below. Verify that a new branch belongs to the authenticated Owner’s tenant and inherits its theme. |
| ANT-13 (proposed) | Brand both public pages | Ambil Antrean and Layar Antrean use the business name, optional logo, branch name, and tenant theme resolved from the branch link. Test two tenants with different branding. The pages display public business fields only. Layar Antrean continues showing called numbers and assigned destinations. |
| ANT-11 (proposed) | Dashboard navigation | Replace Dasbor with Dashboard in headings, links, and accessible labels. The desktop sidebar expands and collapses. The mobile menu opens and closes without covering the content permanently. Keyboard users can open, navigate, and close the menu. |
| ANT-14 (proposed) | One-tap registration and ticket | With several services, each service has a direct action such as **Ambil nomor Teller**. With one service, show one **Ambil nomor** action. An eligible tap produces one ticket. Repeated taps and retries preserve the original request. Show business, branch, service, a prominent ticket number, and the original arrival date and time. Continue tracking the assigned destination after a call. |
| ANT-15 (proposed) | Printer compatibility | Check the target kiosk, OS, printer model, connection, and paper width. Verify direct printing and disconnect behaviour on representative hardware before accepting physical printing. |
| ANT-16 (proposed) | Optional thermal printing | Begin the printer readiness check at page load without delaying service selection or ticket issuance. Show **Printer tidak terhubung** inline when unavailable. On supported hardware, **Cetak tiket** sends the current ticket directly without a browser dialog. Printer failure leaves the digital ticket usable. Reprint uses the same number and original arrival time. |

Navigation can proceed in parallel with scoped profile work and printer discovery. Public branding depends on the profile contract. Printing uses the already-issued digital ticket and depends on the hardware spike. The existing ticket creation timestamp is the source for arrival date and time.

## Design review

Review the [product flows and wireframes](../design/sprint-2-tenant-wireframes.md) on the prototype branch before implementation.

## QA review

| Category | Minimum evidence |
| --- | --- |
| Positive | Tenant and branch updates persist and appear on both public pages. Separate services keep their respective ticket prefixes. |
| Negative | Owners cannot manage another tenant or add branches to it. Branch Admins, Operators, and anonymous visitors cannot add branches or change tenant settings. Invalid links show an unavailable state. Printer timeout, disconnection, and failed jobs leave ticket issuance and the digital ticket usable. |
| Regression | One-service direct registration, role-based staff access, manual dispatch, ticket status, and realtime wallboard continue working. |
| End-to-end | Save profiles for two tenants, open each tenant’s links, issue a Teller ticket, call it, and check both customer and wallboard. On the selected kiosk, verify direct print and then reprint the same ticket. |

Report browser-preview, PostgreSQL/API, and physical printer evidence explicitly. Mark unrun hardware checks as blocked with the missing device details. [Definition of Done](../engineering/definition-of-done.md)

## Decisions for review

1. **Owner and branch permissions.** Confirmed: the Owner manages their tenant profile and theme and adds branches within that tenant. Branch Admin manages their assigned branch. The current roles are Branch Admin and Operator. Confirm first-Owner provisioning and how a newly added branch receives its initial Branch Admin before implementation.
2. **Theme and profile defaults.** Proposed: start with accessible theme presets and a default, an optional logo, and the branch’s local time zone for public ticket timestamps. Decide whether a reprint retains past business, branch, and service labels after a profile change. Confirm how the logo and branch time zone are supplied before implementation.
3. **Printer target.** Confirm the kiosk device and OS, printer model, connection type, and paper width. Select a supported local print integration for that setup and validate the format on hardware. The browser alone cannot reliably discover arbitrary installed printers or print silently on public devices.

Keep implementation within the existing approval gates. Use one review package for the sprint. A production release remains a separate approval.
