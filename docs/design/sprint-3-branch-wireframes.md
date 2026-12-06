# Sprint 3 · Branch dashboard, operator, and wallboard wireframes

**Status** Proposed for Product Owner review. Numeric examples are synthetic. [Groomed stories](../sprints/sprint-3-branch-pilot.md) · [UI and UX standards](ui-ux-standards.md)

## Admin Cabang · Dashboard · ANT-19 and ANT-20

Desktop uses the staff sidebar and a service table. Mobile uses stacked service rows with their own metric labels. The service filter applies to live counts and the trend. The date controls belong inside the trend section.

```text
Desktop
┌────────────────┬───────────────────────────────────────────────────────┐
│ Bank Contoh    │ Dashboard · Cabang Menteng                            │
│ Cabang Menteng │ Layanan [Semua layanan ▾]                             │
│ Dashboard      │ Antrean saat ini                                      │
│ Profil Cabang  │ [Menunggu 6] [Dipanggil 2] [Selesai hari ini 18]        │
│ Layanan        │ Layanan           Menunggu   Dipanggil   Selesai hari ini │
│ Loket          │ Customer Service      4          1                10 │
│ Operator       │ Teller                2          1                 8 │
│ QR             │ Tren harian · 7 hari terakhir · WIB                   │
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

## Operator loket · ANT-05

```text
Cabang Menteng · Loket Teller 1
Layanan Teller

Loket bebas                 Tiket sedang dilayani
Belum ada tiket aktif       B-014
2 tiket menunggu            [Selesaikan]
[Panggil berikutnya]
```

Keep the name of the assigned counter and service visible. When the queue is empty, display **Belum ada antrean menunggu** and make the call action unavailable. Disable the active action during a request. Use **Memanggil…** or **Menyelesaikan…** and announce confirmed results. After completion, the Operator actively chooses when to call the next ticket.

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
