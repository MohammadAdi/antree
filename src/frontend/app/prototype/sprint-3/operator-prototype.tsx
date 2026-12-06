"use client";

import { ArrowRight, Check, Settings2, Ticket as TicketIcon } from "lucide-react";
import { useRef, useState } from "react";
import styles from "./operator-prototype.module.css";

type Ticket = { number: string; arrival: string };
type Counter = { name: string; service: string; active: Ticket | null; waiting: Ticket[] };
type Action = "call" | "complete";

const initialCounters: Counter[] = [
  {
    name: "Teller 1", service: "Teller",
    active: { number: "B-014", arrival: "09.09" },
    waiting: [{ number: "B-015", arrival: "09.12" }, { number: "B-016", arrival: "09.15" }],
  },
  {
    name: "CS 1", service: "Customer Service",
    active: null,
    waiting: [{ number: "A-008", arrival: "09.10" }, { number: "A-009", arrival: "09.16" }],
  },
];

export function OperatorPrototype() {
  const [counters, setCounters] = useState(initialCounters);
  const [selected, setSelected] = useState(initialCounters[0].name);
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
    setCounters((current) => current.map((item) => {
      if (item.name !== counter.name) return item;
      return action === "complete"
        ? { ...item, active: null }
        : { ...item, active: ticket, waiting: item.waiting.slice(1) };
    }));
    setNotice(action === "complete" ? `Tiket ${ticket.number} selesai.` : `Tiket ${ticket.number} dipanggil.`);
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
