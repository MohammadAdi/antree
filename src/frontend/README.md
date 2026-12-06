# Antree frontend

Use Node.js 22 or later. From `src/frontend`, run `npm ci` and `npm run dev`. Run `npm run build` followed by `npm start` to verify the production build.

| Route | Journey |
| --- | --- |
| `/` | Operator calls and completes tickets. The page also shows a QR code for registration. |
| `/ambil` | Customer selects a service when several are available, takes a number, and sees the destination when called. |
| `/layar` | Public display shows the active ticket numbers and their destinations. |
| `/admin` | Staff sign-in. Owner opens the Company dashboard. Branch Admin opens the assigned branch workspace. The default preview offers a synthetic Branch Admin demo. |
| `/operator` | Staff sign-in and queue operations at the assigned counter in API mode. |
| `/aktivasi` | Single-use operator activation and password setup in API mode. |

## Feature boundaries

`app/` contains Next.js entry points and selects the queue adapter. The queue feature under `features/queue/` owns its domain types, application ports for customer, operator, and display clients, infrastructure adapters, and presentation components. The presentation depends on the ports. HTTP, SignalR, and browser storage live in Infrastructure. See [ADR 002](../../docs/decisions/002-frontend-clean-architecture.md).

## Default mock mode

With no queue environment variables, Antree uses synthetic data. Open the routes in tabs of the same browser profile on the same origin to share branch settings and ticket state. A different device or browser profile has a separate demo. Until an admin creates services, the demo uses a sample service with a ticket at the counter and three waiting tickets.

For Vercel, use `src/frontend` as the project root and the Next.js preset. Leave the pilot API variables unset for mock previews.

## Staff sign-in

Open `/admin` and select **Masuk sebagai admin demo** on the default preview. This session stays in the browser tab and uses synthetic branch context.

For actual local sign-in, apply the [backend migrations and provision an account](../backend/README.md). Set the server-side `ANTREE_STAFF_API_ORIGIN` variable before running or building Next.js. For the API running on local port 5080, use:

```sh
ANTREE_STAFF_API_ORIGIN=http://127.0.0.1:5080 npm run dev
```

Open `/admin` and enter the provisioned email and password. Next.js forwards the staff endpoints. The browser uses same-origin cookies and the backend handles antiforgery, authentication, and session revocation. Keep passwords out of frontend environment variables and source control. Hosted staff access requires an approved HTTPS topology.

### Branch Admin walkthrough

Start the API with a branch and a provisioned admin. Set both `ANTREE_STAFF_API_ORIGIN` and `NEXT_PUBLIC_ANTREE_API_URL` to that API. Add the frontend origin to the Development CORS settings. In `/admin`, create Customer Service (A) and Teller (B), add a counter for Teller, and invite an operator. Open the activation link in another browser profile, set a password, and sign in at `/operator`. Use the QR link in a customer profile, select Teller, and call the ticket from `/operator`. For the real-time wallboard, use `/layar` with the same `tenant` and `branch` query parameters as the QR link.

The demo uses the services created in Admin Cabang for QR registration. Customers pick a service when the branch has several and take a number directly when it has one. Operators select their configured counter in the demo dashboard. A counter calls only tickets waiting for its assigned service. The customer and display show the counter name after dispatch.

## Local API mode

Start the [backend](../backend/README.md) in Development using the synthetic fixtures. For the example below, set `Pilot__CorsOrigins__0=http://127.0.0.1:3002` on the API and run it on `http://127.0.0.1:5080`.

Set these variables in the frontend process before running or building. These public values identify the API and its scope.

```sh
export NEXT_PUBLIC_ANTREE_API_URL=http://127.0.0.1:5080
export NEXT_PUBLIC_ANTREE_TENANT_ID=10000000-0000-4000-8000-000000000001
export NEXT_PUBLIC_ANTREE_BRANCH_ID=20000000-0000-4000-8000-000000000001
export NEXT_PUBLIC_ANTREE_COUNTER_ID=40000000-0000-4000-8000-000000000003
npm run dev -- --hostname 127.0.0.1 --port 3002
```

Open the three routes in separate browser profiles. Enter the backend's **development-only Teller operator key** interactively on the operator page. Keep the key out of public environment variables and source control. The operator page retains the key only until it closes or reloads. Register a Teller ticket from the customer page, call it in the operator page, and confirm the ticket and display show Loket Teller. Reload the customer page to verify that the ticket can recover its current status.

The frontend demo is still the public preview. API mode is for trusted development use; production operator identity and hosting are pending.


### Sprint 2 review

The Vercel sprint preview at `/prototype/sprint-2` uses labeled simulation data. For a database-backed review, start the local .NET API and PostgreSQL and use `/admin` with a provisioned Owner or Branch Admin account.

Open the Owner dashboard to filter aggregate visits by branch and dates. Use Manajemen Cabang to add branches, then provision a Branch Admin for operational setup. The Branch Admin can edit optional operating hours, set up services and counters, and share the branch registration QR. In API mode the customer taps a service card once and receives a digital receipt. Its QR opens a read-only status page in a separate browser. Both the public registration page and the wallboard use the Company identity and theme.

Logo configuration in API mode takes an optional HTTPS image URL. Physical printer integration is deferred.
