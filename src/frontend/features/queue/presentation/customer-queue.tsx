import { ArrowRight, Ticket as TicketIcon } from "lucide-react";
import { useState } from "react";
import type { CustomerQueue as CustomerQueueClient } from "../application/queue-ports";
import { statusLabels } from "./ticket-labels";
import { useQueueAction, useQueueResource } from "./use-queue-resource";

export function CustomerQueue({ client }: { client: CustomerQueueClient }) {
  const [selection, setSelection] = useState("");
  const branch = useQueueResource(client.readBranch, client.watchBranch);
  const { value, error, refresh } = useQueueResource(client.readTicket, client.watchTicket);
  const { busy, message, run } = useQueueAction(refresh);
  const ticket = value?.ticket;
  const services = branch.value?.services ?? [];
  const serviceId = services.length === 1 ? services[0].id : services.find((service) => service.id === selection)?.id;
  const selected = services.find((service) => service.id === (ticket?.serviceId ?? serviceId));
  const hasTicket = ticket && ticket.status !== "completed";
  const statusMessage = ticket?.status === "called" ? `Silakan menuju ${ticket.counterName}.`
    : ticket?.status === "completed" ? "Terima kasih. Layanan Anda sudah selesai."
    : value?.peopleAhead !== undefined ? `${value.peopleAhead} antrean di depan Anda`
    : "Tunggu nomor Anda dipanggil.";

  return (
    <section className="panel customer-card" aria-labelledby="customer-title">
      <span className="panel-icon"><TicketIcon size={23} /></span>
      <h1 id="customer-title">{ticket ? "Tiket antrean Anda" : "Ambil nomor antrean"}</h1>
      {branch.value && <p>{branch.value.name}{selected && ` · ${selected.name}`}</p>}
      {(branch.error || error || message) && <p className="alert" role="alert">{message || "Data antrean belum bisa dimuat."}</p>}
      {!branch.error && !error && (!branch.value || !value) && <p className="loading" role="status">Memuat antrean…</p>}
      {ticket && <div className="customer-ticket" aria-live="polite">
        <span className={`pill ${ticket.status}`}>{statusLabels[ticket.status]}</span>
        <strong>{ticket.number}</strong>
        <p>{statusMessage}</p>
      </div>}
      {!hasTicket && branch.value && value && (
        <form className="customer-form" onSubmit={(event) => {
          event.preventDefault();
          if (serviceId) void run(() => client.register(serviceId));
        }}>
          {services.length > 1 && <div className="field">
            <label htmlFor="queue-service">Pilih layanan</label>
            <select id="queue-service" value={selection} onChange={(event) => setSelection(event.target.value)} required disabled={busy}>
              <option value="">Pilih layanan</option>
              {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
            </select>
          </div>}
          {services.length === 0 ? <p className="empty-state">Belum ada layanan tersedia.</p> :
            <button className="button button-primary" disabled={busy || !!error || !serviceId} type="submit">
              {busy ? "Memproses…" : ticket ? "Ambil tiket baru" : "Ambil nomor"} <ArrowRight size={18} />
            </button>}
        </form>
      )}
      {value?.currentNumber && ticket?.status !== "called" &&
        <p className="customer-current">Sedang dipanggil <strong>{value.currentNumber}</strong></p>}
    </section>
  );
}
