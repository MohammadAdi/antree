"use client";

import { ArrowRight, Check, Settings2, Ticket as TicketIcon } from "lucide-react";
import { useRef, useState } from "react";
import { updateDemoCounter, useDemoCounters } from "./branch-demo";
import styles from "./operator-prototype.module.css";

type Action = "call" | "complete";

export function OperatorPrototype() {
  const counters = useDemoCounters();
  const [selected, setSelected] = useState(counters[0].name);
  const [pending, setPending] = useState<Action | null>(null);
  const [notice, setNotice] = useState("");
  const running = useRef(false);
  const counter = counters.find(({ name }) => name === selected) ?? counters[0];
  const next = counter.waiting[0];

  async function act(action: Action) {
    const ticket = action === "complete" ? counter.active : next;
    if (running.current || !ticket || (action === "call" && counter.active)) return;

    running.current = true;
    setPending(action);
    setNotice("");
    await new Promise((resolve) => setTimeout(resolve, 300));
    const updated = updateDemoCounter(counter.name, action, ticket.number);
    setNotice(updated
      ? action === "complete" ? `Tiket ${updated.number} selesai.` : `Tiket ${updated.number} dipanggil.`
      : "Antrean sudah berubah. Periksa status tiket.");
    setPending(null);
    running.current = false;
  }

  return (
    <main className={styles.workspace} aria-labelledby="operator-title">
      <header className={styles.header}>
        <div>
          <p className={styles.branch}><TicketIcon size={18} aria-hidden="true" /> Bank Contoh · Cabang Menteng</p>
          <h1 id="operator-title">Selamat datang, Rina</h1>
          <p className={styles.badge}>Data simulasi</p>
        </div>
        <details className={styles.settings}>
          <summary><Settings2 size={18} aria-hidden="true" /> Pengaturan</summary>
          <p>Hubungi Admin Cabang jika penugasan loket perlu diubah.</p>
        </details>
      </header>

      <section className={styles.scope} aria-label="Penugasan loket">
        <label htmlFor="prototype-counter">Pilih loket
          <select id="prototype-counter" value={counter.name} disabled={pending !== null} onChange={(event) => {
            setSelected(event.target.value);
            setNotice("");
          }}>
            {counters.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div><span>Layanan</span><strong>{counter.service}</strong></div>
      </section>

      <section className={styles.active} aria-labelledby="active-title" aria-busy={pending !== null}>
        <h2 id="active-title">Tiket aktif</h2>
        {counter.active ? <div className={styles.activeTicket}>
          <strong>{counter.active.number}</strong><span>Sedang dilayani</span>
        </div> : <p className={styles.idle}>Belum ada tiket aktif</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.call} disabled={pending !== null || !!counter.active || !next}
            onClick={() => void act("call")}>
            {pending === "call" ? "Memanggil…" : "Panggil berikutnya"} <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className={styles.complete} disabled={pending !== null || !counter.active}
            onClick={() => void act("complete")}>
            <Check size={18} aria-hidden="true" /> {pending === "complete" ? "Menyelesaikan…" : "Selesaikan"}
          </button>
        </div>
      </section>
      <p className={styles.notice} role="status">{notice}</p>

      <section className={styles.queue} aria-labelledby="queue-title">
        <div className={styles.queueHeading}>
          <h2 id="queue-title">Daftar Antrean</h2>
          <span>{counter.waiting.length} menunggu</span>
        </div>
        {counter.waiting.length ? <table>
          <thead><tr><th scope="col">Nomor</th><th scope="col">Kedatangan</th><th scope="col">Status</th></tr></thead>
          <tbody>{counter.waiting.map((ticket) => <tr key={ticket.number}>
            <th scope="row">{ticket.number}</th>
            <td><time dateTime={ticket.arrival.replace(".", ":")}>{ticket.arrival}</time></td>
            <td><span className="pill waiting">Menunggu</span></td>
          </tr>)}</tbody>
        </table> : <p className={styles.empty}>Belum ada antrean menunggu.</p>}
      </section>
    </main>
  );
}
