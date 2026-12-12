# Sprint 3 · Branch dashboard, operator, and wallboard wireframes

**Status** Proposed for Product Owner review. The Branch Admin and operator prototypes are interactive and use synthetic data. [Groomed stories](../sprints/sprint-3-branch-pilot.md) · [UI and UX standards](ui-ux-standards.md)

## Admin Cabang · Dashboard · ANT-19 and ANT-20

Open `/prototype/sprint-3/cabang` in the branch preview. The staff menu includes **Dashboard** and **Pengaturan**. Branch Admin can open the public demo through **Ambil Antrean** and **Layar Antrean** in the same menu, including the mobile drawer. Settings group the branch profile, services, counters, and staff access. The dashboard, operator, customer, and wallboard share simulated queue data when opened on the same origin in the same browser profile.

Desktop uses a collapsible staff sidebar and side-by-side service metrics. The compact sidebar keeps labelled icons for navigation. Mobile uses stacked service rows with their own metric labels. The service filter applies to live counts and the trend. The date controls belong inside the trend section.

```text
Desktop
┌────────────────┬───────────────────────────────────────────────────────┐
│ Bank Contoh    │ Dashboard · Cabang Menteng                            │
│ Cabang Menteng │ Layanan [Semua layanan ▾]                             │
│ Dashboard      │ Antrean saat ini                                      │
│ Pengaturan     │ [Menunggu 6] [Dipanggil 2] [Selesai hari ini 18]        │
│                │ Layanan           Menunggu   Dipanggil   Selesai hari ini │
│                │ Customer Service      4          1                10 │
│                │ Teller                2          1                 8 │
│                │ Tren harian · 7 hari terakhir · WIB                   │
│                │ [Dari tanggal] [Sampai tanggal]                        │
│                │ Tiket diterbitkan / Tiket selesai    [Lihat data]      │
└────────────────┴───────────────────────────────────────────────────────┘
```

```text
Mobile
Bank Contoh · Cabang Menteng        [Menu]
Dashboard
Layanan
[Semua layanan                      ▾]
Antrean saat ini
[Menunggu 6]         [Dipanggil 2]
[Selesai hari ini 18]

Customer Service
Menunggu 4 · Dipanggil 1 · Selesai hari ini 10
Teller
Menunggu 2 · Dipanggil 1 · Selesai hari ini 8

Tren harian · 7 hari terakhir · WIB
Dari tanggal       [tanggal]
Sampai tanggal     [tanggal]
Tiket diterbitkan / Tiket selesai
[Lihat data]
```

- Keep the assigned branch visible. Put **Data simulasi** beside the trend in the demo. Show the branch time zone near the active period.
- Provide numeric labels and an accessible data view for the chart. Keep chart series distinguishable without color. On narrow viewports, stack date inputs and service facts.
- Use a 44 CSS px minimum primary touch target, visible keyboard focus, and labelled controls. The mobile menu restores focus to its trigger when closed. Long service and Company names wrap.

## Operator · Counter workspace · ANT-05

Open `/prototype/sprint-3` in the branch preview to review the operator workspace with simulated assignments, calls, and completions.

After sign-in, the Operator lands on a single counter workspace. The header provides the greeting and settings. The placement of **Keluar** is deferred. Keep the primary actions above the queue list on both desktop and mobile.

```text
Selamat datang, Rina             [Pengaturan]
Cabang Menteng

Loket     [Loket Teller 1]       Layanan Teller

Tiket aktif
B-014                            Sedang dilayani
[Panggil berikutnya]             [Selesaikan]

Daftar antrean
Nomor     Waktu kedatangan       Status
B-015     09.12                  Menunggu
B-016     09.15                  Menunggu
```

- Use the staff member's authenticated display name when available. Use **Selamat datang** when the session has no display name.
- Preselect the counter for a single assignment, as in the current pilot model. Show **Pilih loket** when an account has more than one authorized assignment. The server must verify the selected counter and its service before allowing any action. If there is no assignment, show **Loket belum ditugaskan** and keep queue actions disabled.
- Place **Pengaturan** in the header and keep the workspace free of sidebar navigation. **Pengaturan** opens local workspace options or assignment information in place. Branch and staff permissions remain in Branch Admin settings.
- Show **Daftar antrean** below the actions, scoped to the selected counter's service. List waiting tickets in dispatch order with ticket number, arrival time, and status. Display the current ticket separately above the list.
- Enable **Panggil berikutnya** when the counter is idle and an eligible ticket is waiting. Enable **Selesaikan** when the counter has an active ticket. On an empty queue, display **Belum ada antrean menunggu**. Disable both controls during a pending action, and announce results. After completion, the Operator decides when to call again.

```mermaid
stateDiagram-v2
    Idle --> Calling: Panggil berikutnya
    Calling --> Serving: API confirms assignment
    Calling --> Idle: Empty or failed call
    Serving --> Completing: Selesaikan
    Completing --> Idle: API confirms completion
    Completing --> Serving: Completion failed
```

On a lost response, refresh the assigned counter and preserve the same call request identifier if retry is required. Keep the ticket visible until the API confirms completion.

## Layar Antrean · ANT-22

```text
Bank Contoh · Cabang Menteng

Sedang dipanggil
B-014
Silakan menuju Loket Teller 1
```

Use a large number and a high-contrast destination label. Use text for the call status and omit the decorative speaker. When multiple tickets are being called, retain their number and destination in the active calls list.

## Feedback and recovery

| State | Dashboard | Operator and public display |
| --- | --- | --- |
| Loading | Keep the branch, filters, and section titles visible. Show a loading indicator in the affected section. | Show the current counter or branch identity and an accessible loading message. |
| Empty | Distinguish no configured services from services with zero activity. Show zero-value dates in the trend. | Use **Belum ada antrean menunggu** or **Belum ada panggilan**. |
| Failed | Show an inline retry. Keep the current filter selection. | Keep the active ticket visible when completion fails. Refresh the counter state before retrying an uncertain action. |
| Reconnecting | Label the last snapshot **Data belum diperbarui** until refreshed. | Mark the last known call as stale and refresh once connected. |
| Access denied | Explain the lack of branch access and provide the authorized route back. | Keep operator actions unavailable without an assigned role and counter. |
