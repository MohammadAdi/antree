# Sprint 2 · Owner experience review

**Status** Prototype acceptance criteria. The Owner permission clarification and optional branch hours are confirmed. Profile additions, layout values, and analytics defaults are prototype proposals.

## Owner and public access

The Owner manages the Company profile and branches and can view aggregate visit analytics for their own Company. The Owner Dashboard and staff menus on desktop and mobile omit live queue state, Ambil Antrean, Layar Antrean, and actions for taking, calling, or completing tickets. The Branch Admin sees the assigned branch profile and its approved operational links. The Operator retains the assigned counter scope. The public ticket and wallboard views open from their own branch links without staff login. The prototype exposes these views through separate review URLs. Staff API enforcement belongs to the implementation review.

The review baseline rendered public-view shortcuts and live queue counts in the Owner experience. Its company form had name, logo, and theme. A list reset removed the branch card’s horizontal inset, and the hours field accepted blanks without an explicit optional label. The phone screenshot showed the desktop sidebar. Validate the revised experience at handset widths and verify the reported device separately when available.

## Profile and layout

| Area | Review proposal | Acceptance |
| --- | --- | --- |
| Profil Company | Group company name, logo, and theme under identity. Add company type, office address, public email or phone, and website as optional fields. Label public-facing fields explicitly and keep branch contact information separate. | The Owner can save the company name on its own. Use Identitas, Kontak, and Branding sections, one save action, inline validation, and a branding preview. |
| Phone layout | Use a menu drawer in place of the persistent desktop sidebar at handset widths. Align title, cards, and actions to a shared column. Use 16 px outer gutters, a one-column form, and at least 44 px targets as initial values. | Test at 320, 375, and 430 px with long company names and form errors. No horizontal scroll, clipped buttons, or zoom required for reading. Test the reported phone browser separately. |
| Branch hours | Label **Jam operasional (opsional)**. Leave it blank by default and allow it to be cleared when editing. Treat it as information. | A branch can be created and edited with empty hours. Clearing the field saves successfully. Staff can see **Belum diatur**. Public screens omit empty hours, and registration remains available. |
| Analitik Kunjungan | Count distinct successfully issued ticket IDs per day. Use **Tiket diterbitkan** as the metric label. Show the date period and branch filter and label prototype data **Simulasi**. | Count each successfully issued ticket once for its original issue date, including tickets later called or completed. Failed requests, page views, retries returning the same ticket, and reprints add zero. Filter totals and chart together within the Owner's Company. Verify a date or branch scope with no tickets shows an empty state. |

## Review checklist

- Verify Owner and Branch Admin menus separately in both desktop and mobile layouts. The Owner sees analytics and branch management. The Branch Admin sees the assigned branch. No Owner staff link opens a live queue or ticket action.
- Open the public ticket and wallboard journeys via their scoped links. Check registration with blank hours and customer access without staff login. Verify no staff navigation appears on public pages.
- Test sample analytics with distinct IDs, a branch with zero issued tickets, a replayed request, and a reprint. Detailed ticket and counter state stays out of Owner analytics.
- Review the applicable reporting time zone, privacy of company contact fields, and API access and data isolation before implementation. Keep the order of registration and printer fallback from the [wireframes](sprint-2-tenant-wireframes.md).

## Review links

- Owner Dashboard: `/prototype/sprint-2` or the branch preview root.
- Branch Admin: `/prototype/sprint-2?view=branch-admin`.
- Public registration: `/prototype/sprint-2?view=ambil&branch=menteng`.
- Public wallboard: `/prototype/sprint-2?view=layar&branch=menteng`.

## Analytics prototype revision

The review now demonstrates issued tickets, completed tickets, average wait, and P90 using simulated activity. The default seven-day view compares a higher-volume branch with shorter waits and a lower-volume branch with longer waits. Every day in the selected period is shown, including dates with zero tickets. A branch filter scopes the cards, daily trend, and branch comparison together.

Issued and completed tickets are grouped by their respective UTC timestamps converted to WIB for this prototype. Wait time is measured from issue to call and is grouped by the call date. The P90 uses the nearest-rank method. Tickets without a call time are excluded from the wait sample. Tickets issued through the demo appear in the same browser profile. Completion figures come from sample data because this prototype has no completion action.

Production reporting depends on completion timestamps, a per-branch time zone policy, and server-side tenant scoping. No-show, cancellations, service duration, and staffed counter utilisation are separate product decisions.

The mobile analytics layout provides quick ranges for **Hari ini** and **7 hari terakhir**, with custom dates available underneath. The active branch and range stay above the primary KPI. Daily comparisons share one scale and include numeric labels and a legend. A single selected branch shows its summary without a ranking bar.
