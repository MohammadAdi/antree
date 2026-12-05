# Branch staff access

**Sprint item** ANT-06 in the [Branch Admin sprint](../sprints/branch-admin.md)

**Confirmed scope** A provisioned staff member signs in and out of one authorized branch. Branch Admins can access the admin shell. Operators receive operator access when their account and assignment are available. Public ticket registration continues through the branch QR. See [ANT-06 through ANT-10](../product/product-backlog.md) and [BR-002](../business/business-rules.md).

**Proposed design** Use the mobile wireframe’s Antree header and branch context. The copy below is in Indonesian for pilot review. The wireframe’s demo sign-in becomes an email and password form for a provisioned account.

## Mobile flow

```mermaid
flowchart TD
    Entry[Open protected staff page] --> Session{Verified session?}
    Session -->|No| Form[Masuk ke Antree]
    Form -->|Submit| Verify{Server verifies credentials and scope}
    Verify -->|Failed| Form
    Verify -->|Allowed| Role{Role and assignment}
    Session -->|Yes| Role
    Role -->|Branch Admin| Admin[Admin Cabang and verified branch]
    Role -->|Operator with counter| Counter[Operator and assigned branch and counter]
    Role -->|Scope unavailable or page forbidden| Denied[Akses tidak tersedia]
    Admin --> SignOut[Keluar]
    Counter --> SignOut
    Denied --> SignOut
    SignOut -->|Server confirms| Form
```

| Screen | Mobile hierarchy and controls |
| --- | --- |
| Sign in | Header **Antree**, heading **Masuk ke Antree**, and the hint **Gunakan akun staf yang sudah dibuat.** Stack `Email`, `Kata sandi`, and a full-width `Masuk` button. Use a native email keyboard and password manager autocomplete. |
| Checking session | Keep the Antree header and show **Memeriksa sesi…**. Render protected navigation and branch data only after the server confirms access. |
| Admin shell | Header **Antree** with `Keluar`. Show the verified branch name and **Admin Cabang** above the heading **Pengaturan cabang**. Example context is **Cabang Menteng · Admin Cabang**. |
| Operator context | Show the verified branch name and the assigned counter when available. Example context is **Cabang Menteng · Loket Teller**. Keep admin actions unavailable to this role. An unavailable assignment has its own empty state. |

Show the active branch throughout the protected session. Derive the name and role from the authenticated session response. Deep links and browser state must never establish branch or tenant access. A pilot account with a single branch has a branch label and needs no selector.

## Feedback and recovery

| Condition | Copy | Interaction |
| --- | --- | --- |
| Missing or malformed email | **Masukkan alamat email yang valid.** | Show field feedback and move focus to the first invalid input. |
| Missing password | **Masukkan kata sandi.** | Keep email and focus the password field. |
| Request pending | **Sedang masuk…** | Keep both inputs in place, announce progress, and prevent duplicate submission. |
| Credentials rejected | **Email atau kata sandi salah. Coba lagi.** | Use the same feedback for an unknown email and an incorrect password. Keep email, clear password, and focus the password field. |
| Network unavailable or request timed out | **Koneksi bermasalah. Coba lagi.** | Restore the action and keep email. Send a sign-in request only after a deliberate retry. |
| Session expired | **Sesi berakhir. Masuk kembali untuk melanjutkan.** | Clear protected client state, show the sign-in form, and focus the heading. |
| Role or branch denied | **Akses tidak tersedia.** | Show **Hubungi pengelola akun untuk memeriksa akses Anda.** Keep `Keluar` available for signed-in staff. Omit details of the denied branch, tenant, or staff account. |
| Verified operator without a counter | **Belum ada loket yang ditugaskan.** | Show **Hubungi admin cabang.** Hide queue actions until the operator has an authorized counter. |
| Authorized admin with configuration still pending | **Pengaturan layanan dan loket belum tersedia.** | Keep the active branch and sign-out action. Enable service and counter forms when ANT-07 and ANT-08 are available. |
| Sign-out pending or failed | **Sedang keluar…** or **Belum berhasil keluar. Coba lagi.** | Hide protected content on sign-out request. Return to sign-in after server confirmation. Offer a retry after failure and avoid claiming the session ended. |

Use persistent labels instead of placeholder-only labels. Keep tab order from email to password to sign-in and support form submission with Enter. Use visible focus, field-level error associations, and a live region for async status. At a 320 px viewport, stack content without horizontal scrolling. Size primary controls and sign-out for touch. Place feedback next to the relevant action and avoid relying on color to convey state.

## QA acceptance

- At 320 px and 390 px widths, an admin completes login with touch or keyboard. The active branch and **Admin Cabang** stay visible, and `Keluar` is reachable.
- Unknown email and incorrect password produce the same visible error and leave the user signed out. A pending submission cannot send a second request.
- An anonymous request to a staff page shows sign-in. A valid operator attempting the admin page sees the generic denied state. A manipulated branch or tenant identifier exposes no foreign branch name, configuration, or staff detail through the UI or API.
- A refresh revalidates the session before showing protected data. Expiry and successful sign-out return to sign-in. Browser Back and refresh after sign-out expose no protected data or actions.
- A disconnected or timed-out request clears the pending state and can be retried. The screen reader announces progress and errors without repeated announcements.
- The public branch QR entry works without a staff account. Operator activation and access management are tracked in ANT-09. Service and counter forms are tracked in ANT-07 and ANT-08.

**Open handoff** Backend and frontend agree on the session response, status mapping, and development provisioning before connecting the screen. QA verifies both role enforcement and Indonesian copy with pilot users.
