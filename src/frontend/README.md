# Antree frontend prototype

Use Node.js 22 or later. From `src/frontend`, run `npm ci` and `npm run dev`. To verify a production build, run `npm run build` and `npm start`. The app needs no environment variables.

| Route | Journey |
| --- | --- |
| `/` | Operator finishes the current ticket, calls the next ticket, and filters ticket status. |
| `/ambil` | Customer gets a number and sees position, call, and completion. The operator page includes a QR code for this route. |
| `/layar` | Queue display shows the current call and upcoming numbers. |

Open the routes in separate tabs of the same browser profile on the same origin. Ticket state uses browser storage and synchronizes across those tabs. Scanning the QR code from another device opens that device’s independent demo. The demo starts with a ticket at the counter and three waiting tickets. It uses a single branch and counter, FIFO ordering, and one active customer ticket per browser profile.

The frontend consumes the adapter in `lib/queue-adapter.ts`. The mock implementation is replaceable after backend contracts are approved.

For a later Vercel preview, use `src/frontend` as the project root with the Next.js preset. The [deployment strategy](../../docs/engineering/development-and-deployment.md) covers repository access and plan approval.
