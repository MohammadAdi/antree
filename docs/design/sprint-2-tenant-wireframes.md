# Sprint 2 · Product flows and wireframes

**Status** Proposed for review

**Acceptance criteria** [Sprint 2 backlog and QA](../sprints/sprint-2-tenant-foundation.md)

## Product flows

```mermaid
flowchart TD
    O["Owner signs in"] --> T["Resolve authenticated tenant"]
    T --> P["Edit tenant name, logo and theme"]
    T --> B["Add branch to own tenant"]
    B --> F["Establish first Branch Admin · decision pending"]
    A["Branch Admin signs in"] --> S["Resolve assigned branch"]
    S --> E["Edit assigned branch profile"]
    P --> I["Public tenant and branch identity"]
    E --> I
    Q["Open branch QR link"] --> C["Ambil Antrean · branch identity and services"]
    I --> C
    I --> W["Layar Antrean · branch identity"]
    C --> L["Tap a service card"]
    L --> J["Issue one ticket"]
    J --> D["Show digital ticket and original arrival time"]
    R["Operator calls assigned service ticket"] --> W
    R --> D
    C --> K["On kiosk, check printer in background"]
    K --> H{"Printer ready?"}
    H -->|Yes| X["Enable Cetak tiket when ticket exists"]
    H -->|No| U["Show Printer tidak terhubung"]
    D --> X
    X --> Y["Send same ticket directly to thermal printer"]
    Y --> Z["Show result and keep digital ticket"]
```

If ticket issuance times out, offer retry against the original service and request before allowing another submission. The printer check and print lifecycle do not gate ticket issuance. Layar Antrean reads calls from its own scoped branch link.

## Staff layouts

```text
Owner desktop
[‹ Ciutkan]         Dashboard · Bank Contoh
Dashboard           Manajemen Cabang
Profil Company       Menteng · Jakarta Pusat
Cabang              Kemang  · Jakarta Selatan
```

```text
Owner settings                        Branch Admin
Profil Company                         Profil Cabang · Menteng
Nama perusahaan [Bank Contoh]         Nama cabang [Menteng]
Logo            [Choose logo]         Lokasi      [Jakarta Pusat]
Tema            [Preview preset]      [Simpan cabang]
[Simpan profil]
Tambah Cabang → [Nama] [Kota] [Alamat] [Kontak] [Jam operasional]
```

The desktop sidebar can collapse to labelled icons. On mobile, **Menu** opens a dismissible drawer and restores focus on close. Branch Admin sees the current branch and its settings. Company settings and **Tambah Cabang** are visible to the Owner.

Owner lists show **Belum ada cabang** when empty. The branch form keeps the company context visible. Both forms show saving, saved, inline validation, and access-denied states.

## Wireframe and states

```text
Ambil Antrean                      Layar Antrean
[Logo] Bank Contoh                 [Logo] Bank Contoh · Cabang Menteng
Cabang Menteng                     SEDANG DIPANGGIL

[Ambil nomor CS]                            B-001
[Ambil nomor Teller]                        Loket Teller

Printer tidak terhubung            [Other active calls, if present]
```

```text
Tiket antrean Anda
Bank Contoh · Cabang Menteng
Teller

B-001

5 Desember 2026 · 09.42 WIB
Menunggu / Silakan menuju Loket Teller
[Cetak tiket — available on a ready kiosk]
```

- In Admin, show separate company and branch settings with the current scope visible. Show tenant settings and **Tambah cabang** to the Owner. Branch Admin can edit only their assigned branch profile.
- The customer can act while a configured kiosk checks the printer. A printer message uses visible text and leaves service actions enabled.
- Service actions show a pending state while issuing a ticket. If issuance fails, show a retry for the same request. After issuance, move focus to the ticket heading. Keep the ticket visible during printing and when the printer fails. Prevent concurrent print submissions. If printing fails or the outcome is unclear, let the user retry deliberately.
- If the kiosk acknowledges a print job, show **Tiket dikirim ke printer**. On failure, offer explicit retry of the same ticket. The wallboard shows **Menunggu panggilan** when empty and labels the last known call during reconnect. The wallboard keeps branding in the header and the current number and destination at the largest type sizes. The public pages have loading and unavailable-branch states.
- Use labelled buttons, visible focus, and high-contrast presets. On mobile, opening the sidebar opens a dismissible navigation drawer. The focused menu control is restored on close.

## Interactive preview

Open `/prototype/sprint-2` in the branch preview. The Sprint 2 Vercel preview also opens the same Owner Dashboard at its root URL. The screen uses synthetic data in memory and simulates printer readiness, print requests, and queue calls.

The ticket receipt places the tenant and branch above the title, service, and large number. The QR opens a ticket-specific demo status page. Beneath the scan instruction and dashed separator, show the original arrival weekday and date, then the time on its own line. Demo call updates are shared within the same browser profile.
