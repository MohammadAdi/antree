"use client";

import { useEffect, useState } from "react";
import styles from "../../../../features/company-profile/presentation/workspace.module.css";
import { arrivalDate, arrivalTime, callKey } from "../ticket-preview";

type TrackingTicket = { company: string; branch: string; service: string; number: string; time: Date; called: boolean };

export default function PrototypeTicketStatus() {
  const [ticket, setTicket] = useState<TrackingTicket | null>();

  useEffect(() => {
    const data = new URLSearchParams(window.location.hash.slice(1));
    const id = data.get("id") ?? "";
    const number = data.get("number") ?? "";
    const company = data.get("company") ?? "";
    const branch = data.get("branch") ?? "";
    const service = data.get("service") ?? "";
    const time = new Date(data.get("time") ?? "");
    if (!/^[\da-f-]{36}$/i.test(id) || !/^[AB]-\d{3}$/.test(number) ||
        !company || company.length > 70 || !branch || branch.length > 70 ||
        !["CS", "Teller"].includes(service) || Number.isNaN(time.getTime())) {
      setTicket(null);
      return;
    }

    function refresh() {
      let called = false;
      try { called = localStorage.getItem(callKey(id)) === "called"; } catch { /* The preview still shows the ticket. */ }
      setTicket({ company, branch, service, number, time, called });
    }

    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  return <div className={styles.app}>
    <main className={styles.main}>
      <section className={styles.receipt}>
        <h1>Status Tiket Demo</h1>
        {ticket === undefined ? <p>Memuat tiket…</p> : ticket === null ? <p>Tautan tiket demo tidak tersedia.</p> : <>
          <p className={styles.receiptTenant}>{ticket.company}</p>
          <p>{ticket.branch} · {ticket.service}</p>
          <strong className={styles.receiptNumber}>{ticket.number}</strong>
          <p role="status">{ticket.called ? `Silakan menuju Loket ${ticket.service}` : "Menunggu panggilan"}</p>
          <hr />
          <p className={styles.receiptArrival}>Waktu kedatangan</p>
          <time dateTime={ticket.time.toISOString()}>{arrivalDate.format(ticket.time)}<span>{arrivalTime.format(ticket.time)} WIB</span></time>
          <p className={styles.muted}>Panggilan demo diperbarui di profil browser yang sama.</p>
        </>}
      </section>
    </main>
  </div>;
}
