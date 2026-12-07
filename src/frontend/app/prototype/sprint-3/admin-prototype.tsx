"use client";

import { Building2, LayoutDashboard, Menu, Monitor, PanelLeftClose, PanelLeftOpen, Settings2, Ticket, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { addDays, dateKey } from "../../../features/company-profile/presentation/analytics";
import { useDemoCounters } from "./branch-demo";
import styles from "./admin-prototype.module.css";

const services = ["Customer Service", "Teller", "Informasi"];
const navigation = [
  { label: "Dashboard", Icon: LayoutDashboard },
  { label: "Pengaturan", Icon: Settings2 },
] as const;
const settings = ["Profil Cabang", "Layanan", "Loket", "Akses Staf"] as const;
const number = new Intl.NumberFormat("id-ID");
const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const metricLabels = ["Menunggu", "Dipanggil", "Selesai hari ini"] as const;

type ServiceCounts = { name: string; waiting: number; called: number; completed: number };
type DayCounts = { date: string; issued: number; completed: number };

function countsByDay(day: string, today: string, rows: ServiceCounts[]): DayCounts {
  if (day === today) {
    return rows.reduce((sum, row) => ({
      date: day,
      issued: sum.issued + row.waiting + row.called + row.completed,
      completed: sum.completed + row.completed,
    }), { date: day, issued: 0, completed: 0 });
  }
  const offset = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  return rows.reduce((sum, row) => {
    const issued = offset === 4 || offset > 14 || row.name === "Informasi"
      ? 0 : (row.name === "Teller" ? 12 : 16) + (offset % 5) * 3;
    return { date: day, issued: sum.issued + issued, completed: sum.completed + Math.max(0, issued - 2) };
  }, { date: day, issued: 0, completed: 0 });
}

function Trend({ today, rows }: { today: string; rows: ServiceCounts[] }) {
  const defaultFrom = addDays(today, -6);
  const [draft, setDraft] = useState({ from: defaultFrom, to: today });
  const [period, setPeriod] = useState(draft);
  const [error, setError] = useState("");
  const length = Math.round((Date.parse(period.to) - Date.parse(period.from)) / 86_400_000) + 1;
  const daily = Array.from({ length }, (_, i) => countsByDay(addDays(period.from, i), today, rows));
  const max = Math.max(1, ...daily.flatMap(({ issued, completed }) => [issued, completed]));

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const span = Math.round((Date.parse(draft.to) - Date.parse(draft.from)) / 86_400_000) + 1;
    if (!(span >= 1 && span <= 31) || draft.to > today) {
      setError("Pilih rentang hingga 31 hari dengan tanggal akhir paling lambat hari ini.");
      return;
    }
    setError("");
    setPeriod(draft);
  }

  return <section className={styles.panel} aria-labelledby="trend-title">
    <div className={styles.sectionHeader}>
      <div><h2 id="trend-title">Tren harian</h2>
        <p><time dateTime={period.from}>{date.format(new Date(period.from))}</time> – <time dateTime={period.to}>{date.format(new Date(period.to))}</time> · WIB</p>
      </div>
      <span className={styles.badge}>Data simulasi</span>
    </div>
    <form className={styles.dates} onSubmit={apply} noValidate>
      <label>Dari tanggal<input required type="date" value={draft.from} max={today}
        onChange={(event) => setDraft({ ...draft, from: event.target.value })} /></label>
      <label>Sampai tanggal<input required type="date" value={draft.to} max={today}
        onChange={(event) => setDraft({ ...draft, to: event.target.value })} /></label>
      <button className={styles.primary} type="submit">Terapkan</button>
    </form>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {daily.every(({ issued, completed }) => !issued && !completed) && <p className={styles.empty}>Belum ada aktivitas pada periode ini.</p>}
    <ul className={styles.trend} aria-label="Jumlah tiket per hari">
      {daily.map((day) => <li key={day.date}>
        <time dateTime={day.date}>{date.format(new Date(day.date))}</time>
        <div>{([{ label: "Terbit", value: day.issued }, { label: "Selesai", value: day.completed }]).map(({ label, value }) =>
          <div className={styles.series} key={label}>
            <span>{label}</span><span className={styles.track} aria-hidden="true"><span data-series={label} style={{ width: `${value / max * 100}%` }} /></span>
            <strong>{number.format(value)}</strong>
          </div>)}</div>
      </li>)}
    </ul>
  </section>;
}

export function AdminPrototype() {
  const [view, setView] = useState<typeof navigation[number]["label"]>("Dashboard");
  const [tab, setTab] = useState<typeof settings[number]>("Profil Cabang");
  const [filter, setFilter] = useState("");
  const [today, setToday] = useState("");
  const [branch, setBranch] = useState({ name: "Cabang Menteng", address: "Jakarta Pusat", hours: "Senin–Jumat, 08.00–16.00 WIB" });
  const [saved, setSaved] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const counters = useDemoCounters();
  const rows = services.filter((name) => !filter || name === filter).map((name) =>
    counters.filter(({ service }) => name === service).reduce((sum, counter) => ({
      name, waiting: sum.waiting + counter.waiting.length,
      called: sum.called + Number(!!counter.active), completed: sum.completed + counter.completed,
    }), { name, waiting: 0, called: 0, completed: 0 }),
  );
  const totals = rows.reduce(([waiting, called, completed], item) =>
    [waiting + item.waiting, called + item.called, completed + item.completed], [0, 0, 0]);

  useEffect(() => { setToday(dateKey(new Date())); }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 681px)");
    function closeMobileMenu() {
      if (desktop.matches && drawer.current?.open) drawer.current.close();
    }
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  const links = navigation.map(({ label, Icon }) => <button type="button" key={label} title={label} aria-label={label} aria-current={view === label ? "page" : undefined}
    onClick={() => { setView(label); drawer.current?.close(); }}>
    <Icon size={18} aria-hidden="true" /> <span>{label}</span>
  </button>);

  const publicLinks = [
    { label: "Ambil Antrean", href: "/prototype/sprint-3/ambil", Icon: Ticket },
    { label: "Layar Antrean", href: "/prototype/sprint-3/layar", Icon: Monitor },
  ].map(({ label, href, Icon }) => <Link key={href} href={href} title={label} aria-label={label}>
    <Icon size={18} aria-hidden="true" /> <span>{label}</span>
  </Link>);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget);
    const name = String(input.get("name") ?? "").trim();
    if (!name) return;
    setBranch({ name, address: String(input.get("address") ?? "").trim(), hours: String(input.get("hours") ?? "").trim() });
    setSaved(true);
  }

  const collapseLabel = collapsed ? "Buka sidebar" : "Ciutkan sidebar";
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return <div className={styles.layout} data-collapsed={collapsed}>
    <aside className={styles.sidebar}>
      <div className={styles.brand}><Building2 size={20} aria-hidden="true" /><div><strong>Bank Contoh</strong><span>{branch.name}</span></div></div>
      <button className={styles.collapse} type="button" aria-controls="branch-desktop-menu"
        aria-expanded={!collapsed} aria-label={collapseLabel} title={collapseLabel} onClick={() => setCollapsed(!collapsed)}>
        <CollapseIcon size={18} aria-hidden="true" /> <span>{collapseLabel}</span>
      </button>
      <nav id="branch-desktop-menu" aria-label="Menu utama">
        {links}{publicLinks}
        <Link href="/prototype/sprint-3" title="Demo Operator" aria-label="Demo Operator">
          <UserRound size={18} aria-hidden="true" /> <span>Demo Operator</span>
        </Link>
      </nav>
    </aside>

    <main className={styles.main}>
      <header className={styles.mobileHeader}>
        <div><strong>Bank Contoh</strong><span>{branch.name}</span></div>
        <button ref={menu} className={styles.secondary} type="button" aria-expanded={menuOpen} aria-haspopup="dialog"
          aria-controls="branch-demo-menu" onClick={() => { drawer.current?.showModal(); setMenuOpen(true); }}>
          <Menu size={18} aria-hidden="true" /> Menu
        </button>
      </header>
      <dialog ref={drawer} className={styles.drawer} id="branch-demo-menu" aria-label="Menu cabang"
        onClose={() => { setMenuOpen(false); menu.current?.focus(); }}>
        <div className={styles.sectionHeader}><strong>{branch.name}</strong>
          <button className={styles.secondary} type="button" aria-label="Tutup menu" onClick={() => drawer.current?.close()}><X size={20} /></button>
        </div>
        <nav aria-label="Menu seluler">{links}{publicLinks}</nav>
        <Link href="/prototype/sprint-3">Demo Operator</Link>
      </dialog>

      <div className={styles.heading}><h1>{view}</h1><p>{branch.name} · Admin Cabang</p></div>
      {view === "Dashboard" ? <>
        <section className={styles.panel} aria-labelledby="live-title">
          <div className={styles.sectionHeader}>
            <div><h2 id="live-title">Antrean saat ini</h2><p>Pembaruan dari loket demo di browser ini.</p></div>
            <label>Layanan<select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">Semua layanan</option>
              {services.map((name) => <option key={name}>{name}</option>)}
            </select></label>
          </div>
          <dl className={styles.metrics}>
            {metricLabels.map((label, i) => <div key={label}><dt>{label}</dt><dd>{number.format(totals[i])}</dd></div>)}
          </dl>
          <ul className={styles.services} aria-label="Status per layanan">
            {rows.map(({ name, waiting, called, completed }) => <li key={name}>
              <h3>{name}</h3><dl>{[waiting, called, completed].map((count, i) =>
                <div key={metricLabels[i]}><dt>{metricLabels[i]}</dt><dd>{number.format(count)}</dd></div>)}</dl>
            </li>)}
          </ul>
        </section>
        {today && <Trend key={today} today={today} rows={rows} />}
      </> : <section className={styles.panel} aria-label="Pengaturan cabang">
        <nav className={styles.tabs} aria-label="Bagian pengaturan">
          {settings.map((name) => <button key={name} type="button" aria-pressed={tab === name}
            onClick={() => { setTab(name); setSaved(false); }}>{name}</button>)}
        </nav>
        <h2>{tab}</h2>
        {tab === "Profil Cabang" ? <form className={styles.profile} onSubmit={save}>
          <label>Nama cabang<input name="name" required defaultValue={branch.name} maxLength={100} /></label>
          <label>Alamat<input name="address" defaultValue={branch.address} maxLength={200} /></label>
          <label>Jam operasional (opsional)<input name="hours" defaultValue={branch.hours} maxLength={140} /></label>
          <button className={styles.primary} type="submit">Simpan perubahan</button>
          {saved && <p role="status">Profil cabang demo disimpan.</p>}
        </form> : <ul className={styles.config}>
          {tab === "Layanan" && services.map((service) => <li key={service}>{service}</li>)}
          {tab === "Loket" && counters.map(({ name, service }) => <li key={name}>{name} · {service}</li>)}
          {tab === "Akses Staf" && <li>Rina · Operator · {counters.map(({ name }) => name).join(", ")}</li>}
        </ul>}
      </section>}
    </main>
  </div>;
}
