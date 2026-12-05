import Link from "next/link";
import { ArrowDownRight, ArrowRight, Check, CheckCircle2, ChevronDown, Clock3, Copy, QrCode, Ticket as TicketIcon, Users, Volume2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { QueueAccessError, type OperatorSnapshot, type QueueClients } from "../application/queue-ports";
import type { Ticket } from "../domain/queue";
import { useQueueAction, useQueueResource } from "./use-queue-resource";
import { statusLabels } from "./ticket-labels";

function Stat({ label, value, icon: Icon, tone }: {
  label: string; value: number; icon: typeof Clock3; tone: string;
}) {
  return <div className="stat">
    <span className={`stat-icon ${tone}`}><Icon size={20} /></span>
    <div><p>{label}</p><strong>{value}</strong></div>
  </div>;
}

function RegistrationCard() {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { setUrl(new URL("/ambil", window.location.origin).href); }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel qr-panel" aria-labelledby="qr-title">
      <span className="panel-icon"><QrCode size={19} /></span>
      <h2 id="qr-title">QR pendaftaran</h2>
      <p>Pindai untuk membuka halaman ambil antrean.</p>
      <Link href="/ambil" aria-label="Buka halaman ambil antrean" className="qr-frame">
        {url ? <QRCodeSVG value={url} size={104} marginSize={4} fgColor="#112b28" title="QR pendaftaran antrean" /> : <span className="qr-placeholder" />}
      </Link>
      <div className="qr-links">
        <Link href="/ambil" className="text-link">Buka halaman <ArrowDownRight size={15} /></Link>
        <button className="icon-button" type="button" onClick={() => void copy()} disabled={!url} aria-label={copied ? "Tautan disalin" : "Salin tautan pendaftaran"} title={copied ? "Tautan disalin" : "Salin tautan"}>
          {copied ? <Check size={17} /> : <Copy size={17} />}
        </button>
      </div>
    </section>
  );
}

function TicketList({ tickets }: { tickets: NonNullable<OperatorSnapshot["history"]> }) {
  const [filter, setFilter] = useState<Ticket["status"] | "all">("all");
  const visible = filter === "all" ? tickets : tickets.filter((ticket) => ticket.status === filter);
  return (
    <section className="panel ticket-panel" aria-labelledby="ticket-title">
      <div className="section-heading">
        <div><h2 id="ticket-title">Daftar antrean</h2><p>Pantau tiket dan status layanan.</p></div>
        <div className="filter">
          <select aria-label="Filter status" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
            <option value="all">Semua status</option>
            <option value="waiting">Menunggu</option>
            <option value="called">Dipanggil</option>
            <option value="completed">Selesai</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </div>
      </div>
      {visible.length === 0 ? <p className="empty-state">Belum ada tiket dengan status ini.</p> :
        <table>
          <thead><tr><th scope="col">Nomor tiket</th><th scope="col">Waktu daftar</th><th scope="col">Status</th></tr></thead>
          <tbody>{visible.map((ticket) => (
            <tr key={ticket.id}>
              <th scope="row"><span className="ticket-row"><TicketIcon size={16} /> {ticket.number}</span></th>
              <td>{new Date(ticket.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB</td>
              <td><span className={`pill ${ticket.status}`}>{statusLabels[ticket.status]}</span></td>
            </tr>
          ))}</tbody>
        </table>}
    </section>
  );
}

export function OperatorQueue({ clients }: { clients: QueueClients }) {
  const [key, setKey] = useState("");
  const [counterId, setCounterId] = useState("");
  const demo = clients.mode === "demo";
  const { value: counters, error: counterError } = useQueueResource(
    clients.demoCounters?.read ?? noDemoCounters, clients.demoCounters?.watch, demo,
  );
  const selectedCounter = counters?.find((counter) => counter.id === counterId) ?? counters?.[0];
  const operator = useMemo(() => clients.operator(key, selectedCounter?.id), [clients, key, selectedCounter?.id]);
  const enabled = demo ? Boolean(selectedCounter) : Boolean(key);
  const { value: snapshot, error, refresh } = useQueueResource(operator.read, operator.watch, enabled);
  const { busy, message, run } = useQueueAction(refresh);

  function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKey(String(new FormData(event.currentTarget).get("operatorKey") ?? "").trim());
    event.currentTarget.reset();
  }

  if (demo && !selectedCounter) {
    if (counterError) return <p className="alert" role="alert">Gagal memuat loket. Muat ulang untuk mencoba lagi.</p>;
    return counters
      ? <p className="empty-state">Belum ada loket. Tambahkan loket dari <Link href="/admin">Admin Cabang</Link>.</p>
      : <p className="loading" role="status">Memuat loket…</p>;
  }

  if (!enabled || error instanceof QueueAccessError) {
    return (
      <section className="panel operator-login">
        <h2>Akses loket</h2>
        <p>Gunakan kunci loket dari konfigurasi uji lokal.</p>
        {error instanceof QueueAccessError && <p className="alert" role="alert">Kunci loket tidak valid untuk cabang ini.</p>}
        <form onSubmit={unlock}>
          <label htmlFor="operator-key">Kunci loket</label>
          <input id="operator-key" name="operatorKey" type="password" autoComplete="off" required />
          <button className="button button-primary" type="submit">Buka loket</button>
        </form>
      </section>
    );
  }

  if (!snapshot) return error
    ? <p className="alert" role="alert">Gagal memuat loket. Muat ulang untuk mencoba lagi.</p>
    : <p className="loading" role="status">Memuat antrean…</p>;

  const { currentTicket: current, waitingCount, completedCount, history, name, serviceName } = snapshot;
  const errorMessage = message || (error ? "Koneksi terputus. Status loket akan dimuat ulang." : "");
  return (
    <>
      {errorMessage && <p className="alert" role="alert">{errorMessage}</p>}
      {counters && counters.length > 1 && (
        <div className="field">
          <label htmlFor="demo-counter">Loket operator</label>
          <select id="demo-counter" value={selectedCounter?.id} disabled={busy}
            onChange={(event) => setCounterId(event.target.value)}>
            {counters.map((counter) => (
              <option key={counter.id} value={counter.id}>{counter.name} · {counter.serviceName}</option>
            ))}
          </select>
        </div>
      )}
      <div className="stats">
        <Stat label="Menunggu" value={waitingCount} icon={Clock3} tone="amber" />
        <Stat label="Sedang dilayani" value={current ? 1 : 0} icon={Users} tone="green" />
        {completedCount !== undefined && <Stat label="Selesai" value={completedCount} icon={CheckCircle2} tone="blue" />}
      </div>
      <div className="feature-grid">
        <section className="current" aria-labelledby="current-title">
          <div className="current-content">
            <h2 id="current-title"><Volume2 size={20} /> Antrean saat ini</h2>
            <div className="current-number" aria-live="polite">{current?.number ?? "—"}</div>
            <p>{name} · {serviceName}</p>
            <div className="actions">
              <button className="button button-light" disabled={busy || !!error || !current}
                onClick={() => { if (current) void run(() => operator.complete(current.id)); }}>
                <Check size={18} /> Selesaikan
              </button>
              <button className="button button-outline" disabled={busy || !!error || !!current || !waitingCount}
                onClick={() => void run(operator.callNext)}>
                Panggil berikutnya <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
        <RegistrationCard />
      </div>
      {history && <TicketList tickets={history} />}
    </>
  );
}

async function noDemoCounters() { return []; }
