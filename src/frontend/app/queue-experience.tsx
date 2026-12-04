"use client";

import Link from "next/link";
import {
  ArrowDownRight, ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, CircleHelp, Clock3,
  Copy, LayoutDashboard, MapPin, Monitor, QrCode, Ticket as TicketIcon, Users, Volume2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { getQueueSummary, type QueueSnapshot, type Ticket } from "../lib/queue";
import { queueAdapter } from "../lib/queue-adapter";

type View = "operator" | "customer" | "display";
const statusLabels = { waiting: "Menunggu", called: "Dipanggil", completed: "Selesai" } as const;
const branch = "Cabang Menteng";

function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={light ? "brand brand-light" : "brand"} aria-label="Antree, dasbor operator">
      <span className="brand-icon"><TicketIcon size={21} strokeWidth={2.5} /></span>
      antree<span className="brand-dot">.</span>
    </Link>
  );
}

function Sidebar() {
  const links = [
    { href: "/", label: "Dasbor antrean", icon: LayoutDashboard },
    { href: "/ambil", label: "Ambil antrean", icon: TicketIcon },
    { href: "/layar", label: "Layar antrean", icon: Monitor },
  ];
  return (
    <aside className="sidebar">
      <Brand />
      <div className="branch">
        <span className="branch-icon"><MapPin size={17} /></span>
        <div><strong>{branch}</strong><small>Jakarta Pusat</small></div>
      </div>
      <nav aria-label="Halaman prototipe">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === "/" ? "page" : undefined}>
            <Icon size={18} /> <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="side-note"><CircleHelp size={17} /><span>Mode demo · data simulasi</span></div>
    </aside>
  );
}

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
        {url ? <QRCodeSVG value={url} size={104} marginSize={4} fgColor="#112b28" title="QR pendaftaran Cabang Menteng" /> : <span className="qr-placeholder" />}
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

function TicketList({ tickets }: { tickets: Ticket[] }) {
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

function Operator({ snapshot, busy, run }: {
  snapshot: QueueSnapshot;
  busy: boolean;
  run: (action: () => Promise<void>) => Promise<void>;
}) {
  const { current, waiting, completedCount } = getQueueSummary(snapshot);
  return (
    <>
      <div className="stats">
        <Stat label="Menunggu" value={waiting.length} icon={Clock3} tone="amber" />
        <Stat label="Sedang dilayani" value={current ? 1 : 0} icon={Users} tone="green" />
        <Stat label="Selesai" value={completedCount} icon={CheckCircle2} tone="blue" />
      </div>
      <div className="feature-grid">
        <section className="current" aria-labelledby="current-title">
          <div className="current-content">
            <h2 id="current-title"><Volume2 size={20} /> Antrean saat ini</h2>
            <div className="current-number" aria-live="polite">{current?.number ?? "—"}</div>
            <p>{current ? "Loket 1 · Layanan umum" : "Loket siap memanggil antrean"}</p>
            <div className="actions">
              <button className="button button-light" disabled={busy || !current} onClick={() => { if (current) void run(() => queueAdapter.complete(current.id)); }}>
                <Check size={18} /> Selesaikan
              </button>
              <button className="button button-outline" disabled={busy || !!current || !waiting.length} onClick={() => void run(() => queueAdapter.callNext())}>
                Panggil berikutnya <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
        <RegistrationCard />
      </div>
      <TicketList tickets={snapshot.tickets} />
    </>
  );
}

function Customer({ snapshot, customerId, busy, run }: {
  snapshot: QueueSnapshot;
  customerId: string | null;
  busy: boolean;
  run: (action: () => Promise<void>) => Promise<void>;
}) {
  const ticket = snapshot.tickets.find((item) => item.id === customerId);
  const { current, waiting } = getQueueSummary(snapshot);
  const canRegister = !ticket || ticket.status === "completed";
  const ahead = ticket?.status === "waiting"
    ? waiting.findIndex((item) => item.id === ticket.id) + (current ? 1 : 0) : 0;
  return (
    <section className="panel customer-card" aria-labelledby="customer-title">
      <span className="panel-icon"><TicketIcon size={23} /></span>
      <h1 id="customer-title">{ticket ? "Tiket antrean Anda" : "Ambil nomor antrean"}</h1>
      <p>{branch} · Layanan umum</p>
      {ticket && <div className="customer-ticket" aria-live="polite">
        <span className={`pill ${ticket.status}`}>{statusLabels[ticket.status]}</span>
        <strong>{ticket.number}</strong>
        <p>{ticket.status === "waiting" ? `${ahead} antrean di depan Anda` : ticket.status === "called" ? "Silakan menuju Loket 1." : "Terima kasih. Layanan Anda sudah selesai."}</p>
      </div>}
      {canRegister && <button className="button button-primary" disabled={busy} onClick={() => void run(() => queueAdapter.register())}>
        {busy ? "Memproses…" : ticket ? "Ambil tiket baru" : "Ambil nomor"} <ArrowRight size={18} />
      </button>}
      {current && ticket?.status !== "called" && <p className="customer-current">Sedang dipanggil <strong>{current.number}</strong></p>}
    </section>
  );
}

function Display({ snapshot }: { snapshot: QueueSnapshot }) {
  const { current, waiting } = getQueueSummary(snapshot);
  return (
    <div className="display-grid">
      <section className="display-current" aria-labelledby="display-current">
        <h2 id="display-current"><Volume2 size={24} /> Sedang dipanggil</h2>
        <div aria-live="polite"><strong>{current?.number ?? "—"}</strong><p>{current ? "Silakan menuju Loket 1" : "Menunggu panggilan"}</p></div>
      </section>
      <section className="panel upcoming">
        <h2>Antrean berikutnya</h2>
        {waiting.length ? <ol>{waiting.slice(0, 4).map((ticket) => <li key={ticket.id}><TicketIcon size={18} />{ticket.number}</li>)}</ol> :
          <p className="empty-state">Tidak ada antrean menunggu.</p>}
      </section>
    </div>
  );
}

export function QueueExperience({ view }: { view: View }) {
  const [snapshot, setSnapshot] = useState<QueueSnapshot>();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function refresh() {
      try {
        setSnapshot(queueAdapter.getSnapshot());
        setCustomerId(queueAdapter.getCustomerTicketId());
      } catch {
        setError("Data demo tidak bisa dibuka. Muat ulang halaman atau gunakan browser lain.");
      }
    }
    const unsubscribe = queueAdapter.subscribe(refresh);
    refresh();
    return unsubscribe;
  }, []);

  async function run(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch {
      setError("Tindakan gagal. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const feedback = error ? <p className="alert" role="alert">{error}</p> :
    !snapshot ? <p className="loading" role="status">Memuat antrean…</p> : null;

  if (view === "operator") {
    return (
      <div className="shell">
        <Sidebar />
        <div className="workspace">
          <header className="topbar"><span>Operasional <b>/</b> Antrean</span><span className="environment"><i /> Mode demo</span></header>
          <main className="content">
            <div className="page-heading">
              <div><h1>Dasbor antrean</h1><p>Kelola antrean dan panggilan di satu tempat.</p></div>
              <Link className="button button-white" href="/layar"><Monitor size={18} /> Layar antrean</Link>
            </div>
            {feedback}
            {snapshot && <Operator snapshot={snapshot} busy={busy} run={run} />}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className={view === "display" ? "public-shell display-shell" : "public-shell"}>
      <header className="public-header"><Brand light={view === "display"} /><Link href="/" className="back-link"><ArrowLeft size={16} /> Dasbor</Link></header>
      <main className="public-content">
        {feedback}
        {snapshot && (view === "customer" ? <Customer snapshot={snapshot} customerId={customerId} busy={busy} run={run} /> :
          <><div className="display-heading"><h1>Layar antrean</h1><p>{branch} · Jakarta Pusat</p></div><Display snapshot={snapshot} /></>)}
      </main>
      <footer className="public-footer">Mode demo · Data disimpan di browser ini</footer>
    </div>
  );
}
