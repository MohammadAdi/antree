# Antree frontend

Use Node.js 22 or later. From `src/frontend`, run `npm ci` and `npm run dev`. Run `npm run build` followed by `npm start` to verify the production build.

| Route | Journey |
| --- | --- |
| `/` | Operator calls and completes tickets. The page also shows a QR code for registration. |
| `/ambil` | Customer selects a service when several are available, takes a number, and sees the destination when called. |
| `/layar` | Public display shows the active ticket numbers and their destinations. |

## Feature boundaries

`app/` contains Next.js entry points and selects the queue adapter. The queue feature under `features/queue/` owns its domain types, application ports for customer, operator, and display clients, infrastructure adapters, and presentation components. The presentation depends on the ports. HTTP, SignalR, and browser storage live in Infrastructure. See [ADR 002](../../docs/decisions/002-frontend-clean-architecture.md).

## Default mock mode

With no queue environment variables, Antree uses synthetic data. Open the routes in tabs of the same browser profile on the same origin to share ticket state. A different device or browser profile has a separate demo. The demo starts with a ticket at the counter and three waiting tickets.

For Vercel, use `src/frontend` as the project root and the Next.js preset. Leave the pilot API variables unset for mock previews.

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
