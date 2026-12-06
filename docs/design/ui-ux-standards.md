# Antree UI and UX standards

Apply these standards to Antree web prototypes and implementations. Use the [Sprint 2 wireframes](sprint-2-tenant-wireframes.md) as a reference and the [design review workflow](../engineering/development-and-deployment.md#grooming-and-design-review) for ownership and approval.

## Navigation and scope

- Use the shared staff shell and one Dashboard entry. Render actions and navigation for the signed-in role and active Company or branch. The Owner Dashboard shows company management and aggregate analytics. Branch Admin and Operator access their assigned work. Enforce access on the server.
- On desktop, place identity and links in the collapsible sidebar. Preserve accessible labels and indicate the current page when collapsed. On phones, align company identity left and the **Menu** button right. Use a labelled drawer with keyboard access, Escape dismissal, and focus restoration after closing.
- The public **Ambil Antrean** and **Layar Antrean** routes use their own branch links and show the Company name, optional logo, branch, and approved theme. Keep public screens scoped to the information customers and visitors need.
- Use Indonesian UI copy consistently. Use **Dashboard**, **Profil Company**, **Manajemen Cabang**, **Ambil Antrean**, and **Layar Antrean** for those destinations. Use specific action labels such as **Tambah Cabang** and **Simpan perubahan**.

## Layout and accessibility

- Start from the phone layout. Align headings, cards, forms, and actions to the same content edge. Start with 16 CSS px gutters and 12 CSS px gaps. Stack fields when two columns would squeeze labels, date inputs, or actions.
- Use at least 16 CSS px for form values, a 44 by 44 CSS px target for primary touch controls, and readable labels. Keep text contrast at WCAG AA across supported themes. Use a visible focus indicator and a readable status label alongside color or icons.
- Allow long Company and branch names to wrap. Check for clipped content and horizontal page scroll at 320, 390, and 430 CSS px and a desktop viewport. Preserve useful content when the sidebar changes between modes.
- Group fields by purpose. Mark optional fields explicitly and place validation near the affected field. Keep save and cancel actions predictable. Preserve entered values after a failed request.

## Request and connection feedback

| State | UI behavior |
| --- | --- |
| Loading data | Keep context visible. Show an accessible loading indicator in the affected section and replace it with data, empty state, or recovery action. |
| Action pending | Use a progress label at the action, such as **Menyimpan…**, and prevent duplicate submissions. Keep unrelated controls available when safe. |
| Action successful | Confirm the result with a short accessible notice or toast when it helps the user verify the change. |
| Action failed | Explain what failed and how to retry. Use inline errors for fields and failed reads. For action failures, a toast may supplement persistent guidance. |
| Empty, denied, offline, or reconnecting | Explain the current state and show an allowed next step. Label stale data and recover from the authoritative snapshot when available. |

Use polite announcements for ordinary status changes and alert semantics for action failures requiring attention. Notifications must avoid covering primary controls. Prototypes may simulate pending, successful, and failed results with synthetic data.

## Analytics, tickets, and printer states

- Place the active branch, period, and applicable time zone beside the KPI. Label the measured unit, such as **Tiket diterbitkan**. Use a visible **Data simulasi** label near sample metrics. Include zero-value days and numeric chart labels. Use a common scale for values being compared and expose readable values without relying on color. Explain P90 in user-facing terms when it is shown.
- Let customers take a ticket with one action per service. Show the Company, branch, service, large ticket number, tracking QR, and original arrival date and time. Preserve the ticket identity during retries and reprints.
- Check a configured kiosk printer in the background. An unavailable printer leaves digital ticket issuance usable. Design direct printing only for a supported and approved hardware setup. Record physical hardware evidence separately from browser simulation.
- Make the number and destination legible from the wallboard viewing distance. Pair any voice announcement with the corresponding visual call.

## Review evidence

After grooming, link the role-aware flow, annotated wireframes, loading and failure states, mobile and desktop examples, and open decisions in one sprint prototype review. Verify keyboard navigation, focus handling, long content, scope boundaries, invalid or empty filters, duplicate actions, and recovery on the affected journeys. Have QA record the environment and any hardware or access limitation.
