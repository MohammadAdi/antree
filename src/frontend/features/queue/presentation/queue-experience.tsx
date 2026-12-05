import type { QueueClients } from "../application/queue-ports";
import { CustomerQueue } from "./customer-queue";
import { DisplayQueue } from "./display-queue";
import { OperatorQueue } from "./operator-queue";
import { OperatorShell, PublicShell } from "./queue-shells";

export function QueueExperience({ view, clients }: {
  view: "operator" | "customer" | "display";
  clients: QueueClients;
}) {
  const demo = clients.mode === "demo";
  if (view === "operator") {
    return <OperatorShell demo={demo}><OperatorQueue clients={clients} /></OperatorShell>;
  }
  return (
    <PublicShell display={view === "display"} demo={demo}>
      {view === "customer" ? <CustomerQueue client={clients.customer} /> : <DisplayQueue clients={clients} />}
    </PublicShell>
  );
}
