import type { QueueClients } from "../application/queue-ports";
import { useQueueResource } from "./use-queue-resource";
import { CustomerQueue } from "./customer-queue";
import { DisplayQueue } from "./display-queue";
import { OperatorQueue } from "./operator-queue";
import { OperatorShell, PublicShell } from "./queue-shells";

const noIdentity = async () => undefined;

export function QueueExperience({ view, clients }: {
  view: "operator" | "customer" | "display";
  clients: QueueClients;
}) {
  const demo = clients.mode === "demo";
  const identity = useQueueResource(clients.readIdentity ?? noIdentity, undefined, !demo && view !== "operator");
  if (view === "operator") {
    return <OperatorShell demo={demo}><OperatorQueue clients={clients} /></OperatorShell>;
  }
  return (
    <PublicShell display={view === "display"} demo={demo} identity={identity.value}>
      {!demo && Boolean(identity.error) && <p className="alert" role="alert">Identitas cabang belum dapat dimuat.</p>}
      {view === "customer" ? <CustomerQueue client={clients.customer} identity={identity.value} /> : <DisplayQueue clients={clients} />}
    </PublicShell>
  );
}
