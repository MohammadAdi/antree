# Sprint 2 · Product flows and wireframes

**Status** Final prototype review draft

**Acceptance criteria** [Sprint 2 backlog and QA](../sprints/sprint-2-tenant-foundation.md) and [Owner experience review](sprint-2-owner-feedback.md)

## Product flows

```mermaid
flowchart TD
    O["Owner signs in"] --> T["Resolve authenticated tenant"]
    T --> P["Edit tenant name, logo and theme"]
    T --> B["Add branch to own tenant"]
    T --> G["Dashboard shows aggregate issued tickets by day and branch"]
    B --> F["Establish first Branch Admin · decision pending"]
    A["Branch Admin signs in"] --> S["Resolve assigned branch"]
    S --> E["Edit assigned branch profile and optional hours"]
    P --> I["Public tenant and branch identity"]
    E --> I
    Q["Open branch QR link"] --> C["Ambil Antrean · branch identity and services"]
    I --> C
    V["Open public branch display link"] --> W["Layar Antrean · branch identity"]
    I --> W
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

If ticket issuance times out, offer retry against the original service and request before allowing another submission. The printer check and print lifecycle do not gate ticket issuance. Customers and wallboards open their own scoped public links without staff login. The Owner Dashboard has no path into either operational public view.

## Staff layouts

```text
Owner desktop                     Branch Admin desktop
[‹ Ciutkan]        Dashboard       [‹ Ciutkan]        Cabang Menteng
Dashboard          Bank Contoh     Profil Cabang      Jakarta Pusat
Profil Company     Analitik        [Assigned branch operational links]
Manajemen Cabang   Tiket diterbitkan · Simulasi
                   [Periode] [Semua cabang]
```

```text
Owner settings                         Branch Admin settings
Profil Company                         Profil Cabang · Menteng
Identitas · Nama [Bank Contoh]          Nama cabang [Menteng]
Kontak · Alamat, email, telepon          Lokasi [Jakarta Pusat]
Branding · Logo, tema                    Jam operasional (opsional) [Belum diatur]
[Simpan profil]                         [Simpan cabang]
Tambah Cabang → [Nama] [Kota] [Alamat] [Kontak] [Jam operasional (opsional)]
```

The desktop sidebar can collapse to labelled icons. On mobile, **Menu** opens a dismissible drawer and restores focus on close. Both versions show the menu for the current staff role. Branch Admin sees the assigned branch and approved operational entry links. The Owner sees Company settings and **Tambah Cabang**, with visits represented by a scoped aggregate instead of live ticket or counter details. Public URLs stay separate from Owner navigation.

Owner lists show **Belum ada cabang** when empty. Branch list rows and forms use consistent horizontal insets on desktop and mobile. The branch form keeps the company context visible and accepts blank hours. Unset hours show **Belum diatur** in staff settings. Both forms show saving, saved, inline validation, and access-denied states. Profil Company contact fields are optional prototype proposals and remain separate from branch contacts.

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

- Keep the receipt and wallboard scoped to their own branch. Unset hours do not block ticket issuance.
- The customer can act while a configured kiosk checks the printer. A printer message uses visible text and leaves service actions enabled.
- Service actions show a pending state while issuing a ticket. If issuance fails, show a retry for the same request. After issuance, move focus to the ticket heading. Keep the ticket visible during printing and when the printer fails. Prevent concurrent print submissions. If printing fails or the outcome is unclear, let the user retry deliberately.
- If the kiosk acknowledges a print job, show **Tiket dikirim ke printer**. On failure, offer explicit retry of the same ticket. The wallboard shows **Menunggu panggilan** when empty and labels the last known call during reconnect. The wallboard keeps branding in the header and the current number and destination at the largest type sizes. The public pages have loading and unavailable-branch states.
- Use labelled buttons, visible focus, and high-contrast presets. On mobile, opening the sidebar opens a dismissible navigation drawer. The focused menu control is restored on close.

## Interactive preview

Open `/prototype/sprint-2` in the branch preview. The default staff view is the Owner Dashboard. Use the separate [review links](sprint-2-owner-feedback.md#review-links) to inspect the Branch Admin, customer, and wallboard experiences. Prototype analytics use synthetic issued tickets. The preview simulates queue calls. Printer controls are deferred from the sprint preview.

The ticket receipt places the tenant and branch above the title, service, and large number. The QR opens a ticket-specific demo status page. Beneath the scan instruction and dashed separator, show the original arrival weekday and date, then the time on its own line. Demo call updates are shared within the same browser profile.
