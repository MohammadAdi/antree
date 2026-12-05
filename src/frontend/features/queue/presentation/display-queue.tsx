import { Ticket as TicketIcon, Volume2 } from "lucide-react";
import type { QueueClients } from "../application/queue-ports";
import { useQueueResource } from "./use-queue-resource";

export function DisplayQueue({ clients }: { clients: QueueClients }) {
  const { value, error } = useQueueResource(clients.display.read, clients.display.watch);
  const branch = useQueueResource(clients.customer.readBranch);
  const [current, ...otherCalls] = value?.calls ?? [];

  return (
    <>
      <div className="display-heading"><h1>Layar antrean</h1>{branch.value && <p>{branch.value.name}</p>}</div>
      {error && <p className="alert" role="alert">Status layar belum bisa diperbarui.</p>}
      {!value && !error && <p className="loading" role="status">Memuat antrean…</p>}
      {value && <div className="display-grid">
        <section className="display-current" aria-labelledby="display-current">
          <h2 id="display-current"><Volume2 size={24} /> Sedang dipanggil</h2>
          <div aria-live="polite">
            <strong>{current?.number ?? "—"}</strong>
            <p>{current ? `Silakan menuju ${current.counterName}` : "Menunggu panggilan"}</p>
          </div>
        </section>
        {value.upcoming && <section className="panel upcoming">
          <h2>Antrean berikutnya</h2>
          {value.upcoming.length ? <ol>{value.upcoming.slice(0, 4).map((ticket) => (
            <li key={ticket.id}><TicketIcon size={18} />{ticket.number}</li>
          ))}</ol> : <p className="empty-state">Tidak ada antrean menunggu.</p>}
        </section>}
        {otherCalls.length > 0 && <section className="panel upcoming">
          <h2>Panggilan aktif lainnya</h2>
          <ol>{otherCalls.map((call) => <li key={`${call.counterName}:${call.number}`}>{call.number} · {call.counterName}</li>)}</ol>
        </section>}
      </div>}
    </>
  );
}
