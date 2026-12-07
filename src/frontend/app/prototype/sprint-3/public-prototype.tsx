"use client";

import { ArrowRight, Building2, Ticket as TicketIcon } from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type ReactNode } from "react";
import { issueDemoTicket, useDemoCounters } from "./branch-demo";
import styles from "./public-prototype.module.css";

const customerPath = "/prototype/sprint-3/ambil";
const calendar = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" });

function PublicPrototype({ children }: { children: ReactNode }) {
  return <main className={styles.page}>
    <header className={styles.header}>
      <span className="brand-icon"><Building2 size={19} aria-hidden="true" /></span>
      <div><strong>Bank Contoh</strong><p>Cabang Menteng</p></div>
      <span className={styles.badge}>Data simulasi</span>
    </header>
    {children}
  </main>;
}

export function CustomerPrototype({ ticketNumber }: { ticketNumber?: string }) {
  const counters = useDemoCounters();
  const [selected, setSelected] = useState(ticketNumber);
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);

  const match = counters.flatMap((counter) => [
    ...counter.waiting.map((ticket) => ({ ticket, counter, status: "Menunggu" })),
    ...counter.active ? [{ ticket: counter.active, counter, status: "Dipanggil" }] : [],
    ...(counter.finished ?? []).map((ticket) => ({ ticket, counter, status: "Selesai" })),
  ]).find(({ ticket }) => ticket.number === selected);
  const tracking = selected ? `${customerPath}?${new URLSearchParams({ tiket: selected })}` : undefined;

  function issue(service: string) {
    const ticket = issueDemoTicket(service);
    if (ticket) setSelected(ticket.number);
    else setError("Layanan belum bisa menerima tiket. Coba lagi.");
  }

  return <PublicPrototype>
    {selected ? <section className={styles.panel} aria-labelledby="receipt-title">
      <h1 id="receipt-title">Tiket Antrean Anda</h1>
      {match ? <div className={styles.receipt}>
        <p>{match.counter.service}</p>
        <strong>{selected}</strong>
        <p role="status">{match.status}{match.counter.active?.number === selected ? ` · Silakan menuju Loket ${match.counter.name}` : ""}</p>
        {match.ticket.createdAt && <p className={styles.arrival}>
          Waktu kedatangan<br /><time dateTime={match.ticket.createdAt}>{calendar.format(new Date(match.ticket.createdAt))}<br />{match.ticket.arrival} WIB</time>
        </p>}
        {tracking && origin && <div className={styles.tracking}>
          <QRCodeSVG value={origin + tracking} size={108} marginSize={3} title="QR status tiket" />
          <Link href={tracking}>Buka tautan status tiket</Link>
          <small>Pelacakan demo tersedia di profil browser ini.</small>
        </div>}
      </div> : <p className={styles.message} role="status">Tiket ini tidak ditemukan di profil browser ini.</p>}
      <button className="button button-white" type="button" onClick={() => {
        setSelected(undefined);
        if (ticketNumber) window.history.replaceState(null, "", customerPath);
      }}>Kembali ke pilihan layanan</button>
    </section> : <section className={styles.panel} aria-labelledby="customer-title">
      <h1 id="customer-title">Ambil Antrean</h1>
      <p>Pilih layanan untuk mengambil tiket.</p>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className={styles.services}>{[...new Set(counters.map(({ service }) => service))].map((service) =>
        <button key={service} type="button" onClick={() => issue(service)}>
          <TicketIcon size={20} aria-hidden="true" /><span>{service}</span><ArrowRight size={18} aria-hidden="true" />
        </button>)}</div>
    </section>}
  </PublicPrototype>;
}

export function DisplayPrototype() {
  const active = useDemoCounters().filter((counter) => counter.active);

  return <PublicPrototype>
    <section className={styles.panel} aria-labelledby="display-title">
      <h1 id="display-title">Layar Antrean</h1>
      <h2 className={styles.callLabel}>Sedang dipanggil</h2>
      <div aria-live="polite">
        {active.length ? <ul className={styles.calls}>{active.map((counter) =>
          <li key={counter.name}><strong>{counter.active?.number}</strong><p>Silakan menuju Loket {counter.name}</p></li>)}</ul>
          : <p className={styles.message}>Belum ada panggilan.</p>}
      </div>
    </section>
  </PublicPrototype>;
}
