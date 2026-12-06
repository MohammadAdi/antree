"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Building2, ChevronLeft, ChevronRight, Landmark, LayoutDashboard, LoaderCircle, Menu, Monitor,
  MapPin, Palette, Plus, Printer, Ticket as TicketIcon, X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import styles from "./prototype.module.css";
import { arrivalDate, arrivalTime, callKey } from "./ticket-preview";
import { addDays, dateKey, demoVisits, summarizeVisits } from "./analytics";

const themes = { Hijau: "#12624f", Biru: "#2454a1", Netral: "#484357" };
const services = [{ name: "CS", prefix: "A", counter: "Loket CS" }, { name: "Teller", prefix: "B", counter: "Loket Teller" }];
const initialBranches = [
  { id: "menteng", name: "Cabang Menteng", location: "Jakarta Pusat", address: "Jalan Contoh Menteng No. 1", phone: "", email: "menteng@example.invalid", hours: "Senin–Jumat, 08.00–16.00 WIB" },
  { id: "kemang", name: "Cabang Kemang", location: "Jakarta Selatan", address: "Jalan Contoh Kemang No. 2", phone: "", email: "kemang@example.invalid", hours: "Senin–Jumat, 08.00–16.00 WIB" },
];
const ownerViews = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "company", label: "Profil Company", icon: Palette },
  { id: "branches", label: "Manajemen Cabang", icon: Building2 },
] as const;
const publicViews = [
  { id: "ambil", label: "Ambil Antrean", icon: TicketIcon },
  { id: "layar", label: "Layar Antrean", icon: Monitor },
] as const;
type PublicView = typeof publicViews[number]["id"];
type Entry = "owner" | "branch-admin" | PublicView;
type View = typeof ownerViews[number]["id"] | PublicView | "branch" | "operations";
type Company = { name: string; type: string; address: string; phone: string; email: string; website: string; logo: string; theme: keyof typeof themes };
type Branch = typeof initialBranches[number];
type Ticket = {
  id: string;
  number: string;
  service: typeof services[number];
  time: string;
  company: string;
  branch: string;
  trackingUrl: string;
  called: boolean;
  calledAt?: string;
};
type DemoData = { company: Company; branches: Branch[]; tickets: Record<string, Ticket> };

const initialData: DemoData = {
  company: { name: "Bank Contoh", type: "", address: "", phone: "", email: "", website: "", logo: "", theme: "Hijau" },
  branches: initialBranches,
  tickets: {},
};
const demoKey = "antree:sprint-2:prototype:v2";
const dayLabel = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const periodLabel = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("id-ID");
const waitLabel = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

function formatWait(minutes: number | null) {
  return minutes === null ? "—" : `${waitLabel.format(minutes)} mnt`;
}

function readDemo(fallback: DemoData) {
  try {
    const raw = window.localStorage.getItem(demoKey);
    if (raw) {
      const saved: DemoData = JSON.parse(raw);
      if (saved.company?.name && Object.prototype.hasOwnProperty.call(themes, saved.company.theme) && saved.branches?.length && saved.tickets) {
        return { ...saved, company: { ...initialData.company, ...saved.company } };
      }
    }
  } catch { /* The preview stays usable without browser storage. */ }
  return fallback;
}

function useDemoData() {
  const [data, setData] = useState(initialData);
  const [ready, setReady] = useState(false);
  const latest = useRef(data);

  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event && event.key !== demoKey && event.key !== null) return;
      const stored = readDemo(initialData);
      latest.current = stored;
      setData(stored);
      setReady(true);
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function update(change: (current: DemoData) => DemoData) {
    const next = change(readDemo(latest.current));
    window.localStorage.setItem(demoKey, JSON.stringify(next));
    latest.current = next;
    setData(next);
  }

  return [data, update, ready] as const;
}

type Action = "company" | "branch" | "issue" | "call" | "print";
type Feedback = { kind: "success" | "error"; message: string };

function usePrototypeRequest() {
  const [pending, setPending] = useState<Action>();
  const [feedback, setFeedback] = useState<Feedback>();
  const busy = useRef(false);

  async function run(action: Action, work: () => void | Promise<void>, success: string, failure: string) {
    if (busy.current) return false;
    busy.current = true;
    setPending(action);
    setFeedback(undefined);
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 340));
      await work();
      setFeedback({ kind: "success", message: success });
      return true;
    } catch {
      setFeedback({ kind: "error", message: failure });
      return false;
    } finally {
      busy.current = false;
      setPending(undefined);
    }
  }

  return { pending, feedback, run, dismiss: () => setFeedback(undefined) };
}

function RequestLabel({ pending, idle, loading }: { pending: boolean; idle: string; loading: string }) {
  return pending ? <><LoaderCircle size={18} className={styles.spinner} aria-hidden="true" />{loading}</> : idle;
}

function Brand({ company, detail }: { company: Company; detail?: string }) {
  return <div className={styles.brand}>
    <span style={{ background: themes[company.theme] }}>
      {company.logo ? <img src={company.logo} alt="" /> : <Landmark size={22} aria-hidden="true" />}
    </span>
    <div><strong>{company.name}</strong>{detail && <small>{detail}</small>}</div>
  </div>;
}

function OwnerAnalytics({ data }: { data: DemoData }) {
  const [today] = useState(() => dateKey(new Date()));
  const [from, setFrom] = useState(() => addDays(today, -6));
  const [to, setTo] = useState(today);
  const [branchFilter, setBranchFilter] = useState("");
  const [fixtures] = useState(() => demoVisits(today));
  const presets = [{ label: "Hari ini", days: 1 }, { label: "7 hari terakhir", days: 7 }] as const;
  const selectedBranch = data.branches.find((branch) => branch.id === branchFilter);
  const tickets = [...fixtures, ...Object.entries(data.tickets).map(([branchId, ticket]) => ({ ...ticket, branchId }))];
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  const validPeriod = days >= 1 && days <= 31;
  const summary = summarizeVisits(tickets.filter((item) => !branchFilter || item.branchId === branchFilter), from, to);
  const daily = Array.from({ length: validPeriod ? days : 0 }, (_, index) => {
    const day = addDays(from, index);
    return { day, issued: summary.issuedByDay.get(day) ?? 0, completed: summary.completedByDay.get(day) ?? 0 };
  });
  const branches = (selectedBranch ? [selectedBranch] : data.branches).map((branch) => ({
    ...branch, metrics: summarizeVisits(tickets.filter((ticket) => ticket.branchId === branch.id), from, to),
  })).sort((a, b) => b.metrics.issued - a.metrics.issued);
  const dailyScale = Math.max(1, ...daily.map(({ issued, completed }) => Math.max(issued, completed)));
  const branchScale = Math.max(1, ...branches.map(({ metrics }) => metrics.issued));

  return (
    <section className={styles.analytics} aria-labelledby="visits-title">
      <div className={styles.heading}>
        <div><h2 id="visits-title">Analitik kunjungan</h2><p className={styles.muted}>Satu tiket diterbitkan dihitung sekali.</p></div>
        <span className={styles.badge}>Data simulasi</span>
      </div>
      <div className={styles.periodControls} role="group" aria-label="Pilih periode cepat">
        {presets.map(({ label, days: length }) => {
          const start = addDays(today, 1 - length);
          return <button key={label} type="button" className={styles.periodButton}
            aria-pressed={from === start && to === today} onClick={() => { setFrom(start); setTo(today); }}>
            {label}
          </button>;
        })}
      </div>
      <div className={styles.filterRow} aria-label="Filter kunjungan">
        <label>Cabang<select aria-label="Filter cabang" value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)}>
          <option value="">Semua cabang</option>
          {data.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </select></label>
        <label>Dari tanggal<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
        <label>Sampai tanggal<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
      </div>
      {!validPeriod ? <p className={styles.formError} role="alert">Pilih periode yang valid hingga 31 hari.</p> : (
        <>
          <p className={styles.analyticsScope}>
            {selectedBranch?.name ?? "Semua cabang"} · {periodLabel.formatRange(new Date(from), new Date(to))} · WIB
          </p>
          <div className={styles.metrics}>
            <div className={`${styles.visitTotal} ${styles.primaryMetric}`} role="status"><span>Tiket diterbitkan</span><strong>{numberLabel.format(summary.issued)}</strong></div>
            <div className={styles.visitTotal}><span>Tiket selesai</span><strong>{numberLabel.format(summary.completed)}</strong></div>
            <div className={styles.visitTotal}><span>Rata-rata tunggu</span><strong>{formatWait(summary.average)}</strong></div>
            <div className={styles.visitTotal}><span>P90 waktu tunggu</span><strong>{formatWait(summary.p90)}</strong></div>
          </div>
          <p className={styles.analyticsFootnote}>Waktu tunggu dihitung dari tiket terbit hingga dipanggil. Sampel periode ini: {numberLabel.format(summary.called)} tiket dipanggil.</p>
          {summary.issued === 0 && summary.completed === 0 && <p className={styles.empty}>Belum ada kunjungan pada periode ini.</p>}
          <div className={styles.analyticsGrid}>
            <section className={styles.chartPanel}>
              <h3>Tren harian</h3>
              <ul className={styles.legend} aria-label="Legenda tren">
                <li><span data-series="Terbit" aria-hidden="true" />Terbit</li>
                <li><span data-series="Selesai" aria-hidden="true" />Selesai</li>
              </ul>
              <ul className={styles.trendList}>{daily.map(({ day, issued, completed }) => (
                <li key={day}>
                  <time dateTime={day}>{dayLabel.format(new Date(day))}</time>
                  <div className={styles.trendSeries}>
                    {[{ label: "Terbit", value: issued }, { label: "Selesai", value: completed }].map(({ label, value }) => (
                      <div className={styles.trendMeasure} key={label}>
                        <span className="sr-only">{label}</span>
                        <span className={styles.trendTrack} aria-hidden="true"><span data-series={label} style={{ width: `${value / dailyScale * 100}%` }} /></span>
                        <strong>{numberLabel.format(value)}</strong>
                      </div>
                    ))}
                  </div>
                </li>
              ))}</ul>
            </section>
            <section className={styles.chartPanel}><h3>{selectedBranch ? "Ringkasan cabang" : "Tiket per cabang"}</h3>
              <ul className={styles.visitBranches}>{branches.map(({ id, name, metrics }) => (
                <li key={id}>
                  <div><span>{name}</span><strong>{numberLabel.format(metrics.issued)} tiket</strong></div>
                  {!selectedBranch && <span className={styles.trendTrack} aria-hidden="true"><span style={{ width: `${metrics.issued / branchScale * 100}%` }} /></span>}
                  <small>P90 tunggu {formatWait(metrics.p90)} · {numberLabel.format(metrics.called)} tiket dipanggil</small>
                </li>
              ))}</ul>
            </section>
          </div>
        </>
      )}
    </section>
  );
}

function CompanyProfile({ company, save, pending }: { company: Company; save: (company: Company) => Promise<boolean>; pending: boolean }) {
  const [draft, setDraft] = useState(company);
  const [logoError, setLogoError] = useState("");
  const [logoLoading, setLogoLoading] = useState(false);
  const logoVersion = useRef(0);

  function update<Key extends keyof Company>(key: Key, value: Company[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function loadLogo(file: File | undefined) {
    const request = ++logoVersion.current;
    setLogoLoading(false);
    setLogoError("");
    if (!file) return;
    if (file.size > 2_000_000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setLogoError("Unggah logo PNG, JPG, atau WebP hingga 2 MB.");
      return;
    }
    setLogoLoading(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (request !== logoVersion.current) return;
      update("logo", String(reader.result));
      setLogoLoading(false);
    };
    reader.onerror = () => {
      if (request !== logoVersion.current) return;
      setLogoError("Logo belum dapat dibaca. Pilih file lain.");
      setLogoLoading(false);
    };
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name || logoError || logoLoading) return;
    const updated = {
      ...draft, name, type: draft.type.trim(), address: draft.address.trim(), phone: draft.phone.trim(),
      email: draft.email.trim(), website: draft.website.trim(),
    };
    if (await save(updated)) setDraft(updated);
  }

  return (
    <>
      <div className={styles.pageHeading}><h1>Profil Company</h1><p className={styles.muted}>Identitas, kontak, dan tampilan perusahaan.</p></div>
      <form className={styles.formStack} onSubmit={submit} aria-busy={pending}>
        <section className={styles.panel}>
          <h2>Identitas perusahaan</h2>
          <label>Nama perusahaan<input name="name" value={draft.name} onChange={(event) => update("name", event.target.value)} required maxLength={70} /></label>
          <label>Jenis perusahaan (opsional)<input name="type" value={draft.type} onChange={(event) => update("type", event.target.value)} maxLength={70} /></label>
        </section>
        <section className={styles.panel}>
          <h2>Kontak perusahaan</h2>
          <label>Alamat perusahaan (opsional)<textarea name="address" rows={2} value={draft.address} onChange={(event) => update("address", event.target.value)} maxLength={140} /></label>
          <div className={styles.fields}>
            <label>Telepon perusahaan (opsional)<input name="phone" type="tel" value={draft.phone} onChange={(event) => update("phone", event.target.value)} maxLength={40} /></label>
            <label>Email perusahaan (opsional)<input name="email" type="email" value={draft.email} onChange={(event) => update("email", event.target.value)} maxLength={140} /></label>
          </div>
          <label>Situs web perusahaan (opsional)<input name="website" type="url" placeholder="https://contoh.id"
            value={draft.website} onChange={(event) => update("website", event.target.value)} maxLength={140} /></label>
        </section>
        <section className={styles.panel}>
          <h2>Branding</h2>
          <label>Logo perusahaan (opsional)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"
            aria-describedby={logoError ? "logo-error" : "logo-hint"} aria-invalid={logoError ? true : undefined}
            disabled={pending} onChange={(event) => loadLogo(event.target.files?.[0])} /></label>
          <p className={styles.hint} id="logo-hint">PNG, JPG, atau WebP hingga 2 MB.</p>
          {logoLoading && <p role="status">Memuat logo…</p>}
          {logoError && <p id="logo-error" className={styles.formError} role="alert">{logoError}</p>}
          <label>Tema<select name="theme" value={draft.theme} onChange={(event) => update("theme", event.target.value as Company["theme"])}>
            {Object.keys(themes).map((option) => <option key={option}>{option}</option>)}
          </select></label>
          <div className={styles.brandPreview}>
            <p>Pratinjau identitas</p>
            <Brand company={{ ...draft, name: draft.name.trim() || company.name }} />
          </div>
        </section>
        <button className={styles.primary} type="submit" disabled={pending || !draft.name.trim() || !!logoError || logoLoading}>
          <RequestLabel pending={pending} idle="Simpan perubahan" loading="Menyimpan profil…" />
        </button>
      </form>
    </>
  );
}

function BranchEditor({ branch, company, adding, save, back, backLabel, pending }: {
  branch: Branch; company: string; adding: boolean; save: (branch: Branch) => Promise<boolean>; back: () => void; backLabel: string; pending: boolean;
}) {
  const [notice, setNotice] = useState("");
  const inputs = [
    { key: "location", label: "Kota atau wilayah", type: "text" },
    { key: "address", label: "Alamat lengkap (opsional)", type: "text" },
    { key: "phone", label: "Telepon cabang (opsional)", type: "tel" },
    { key: "email", label: "Email cabang (opsional)", type: "email" },
  ] as const;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const field = (key: string) => String(values.get(key) ?? "").trim();
    const name = field("name");
    if (!name) {
      setNotice("Nama cabang wajib diisi.");
      return;
    }
    setNotice("");
    void save({
      id: adding ? crypto.randomUUID() : branch.id,
      name, location: field("location"), address: field("address"),
      phone: field("phone"), email: field("email"), hours: field("hours"),
    });
  }

  return (
    <>
      <button className={styles.back} type="button" onClick={back}><ChevronLeft size={18} aria-hidden="true" /> {backLabel}</button>
      <div className={styles.pageHeading}><h1>{adding ? "Tambah Cabang" : "Profil Cabang"}</h1>
        <p className={styles.muted}>{adding ? company : `${company} · ${branch.name}`}</p>
      </div>
      <form className={styles.formStack} onSubmit={submit} aria-busy={pending}>
        <section className={styles.panel}>
          <h2>Informasi cabang</h2>
          <label>Nama cabang<input required name="name" maxLength={70} defaultValue={adding ? "" : branch.name} /></label>
          <div className={styles.fields}>
            {inputs.map(({ key, label, type }) => <label key={key}>{label}
              <input name={key} type={type} maxLength={140} defaultValue={adding ? "" : branch[key]} />
            </label>)}
          </div>
          <label>Jam operasional (opsional)<input name="hours" maxLength={140} aria-describedby="hours-hint"
            placeholder="Senin–Jumat, 08.00–16.00 WIB" defaultValue={adding ? "" : branch.hours} /></label>
          <p className={styles.hint} id="hours-hint">Kosongkan jika jadwal belum diatur.</p>
        </section>
        {notice && <p role="alert" className={styles.formError}>{notice}</p>}
        <button className={styles.primary} type="submit" disabled={pending}>
          <RequestLabel pending={pending} idle={adding ? "Tambah Cabang" : "Simpan perubahan"} loading="Menyimpan cabang…" />
        </button>
      </form>
    </>
  );
}

function Prototype({ entry, publicBranchId }: { entry: Entry; publicBranchId?: string }) {
  const [view, setView] = useState<View>(entry === "owner" ? "dashboard" : entry === "branch-admin" ? "operations" : entry);
  const [collapsed, setCollapsed] = useState(false);
  const [data, updateData, ready] = useDemoData();
  const [branchId, setBranchId] = useState(initialBranches[0].id);
  const [adding, setAdding] = useState(false);
  const [printerReady, setPrinterReady] = useState(false);
  const { pending, feedback, run, dismiss } = usePrototypeRequest();
  const drawer = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 680px)");
    const closeOnDesktop = () => {
      if (!mobile.matches) drawer.current?.close();
    };
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, []);
  const { company, branches, tickets } = data;
  const isOwner = entry === "owner";
  const isStaff = entry === "branch-admin";
  const isPublic = view === "ambil" || view === "layar";
  const selectedBranch = branches.find((item) => item.id === (isOwner ? branchId : publicBranchId ?? initialBranches[0].id));
  if (!ready) return <p role="status" className={styles.loading}>Memuat prototipe…</p>;
  if (publicBranchId && !selectedBranch) return <p role="alert" className={styles.empty}>Cabang simulasi tidak ditemukan.</p>;
  const branch = selectedBranch ?? branches[0];
  const activeTicket = tickets[branch.id];
  const activeCall = activeTicket?.called ? activeTicket : undefined;
  const nav = isOwner ? ownerViews : [{ id: "operations", label: "Operasional Cabang", icon: Building2 }, ...publicViews] as const;

  function navigate(next: View) {
    setView(next);
    dismiss();
    drawer.current?.close();
  }

  async function saveBranch(updated: Branch) {
    return run("branch", () => {
      if (!isOwner && (!isStaff || adding || updated.id !== branch.id)) throw new Error("Branch access denied.");
      updateData((current) => ({
        ...current,
        branches: adding ? [...current.branches, updated] : current.branches.map((item) => item.id === updated.id ? updated : item),
      }));
      if (adding) {
        setBranchId(updated.id);
        setAdding(false);
        setView("branches");
      }
    }, adding ? "Cabang berhasil ditambahkan." : "Profil cabang berhasil disimpan.",
    "Cabang belum tersimpan. Coba lagi.");
  }

  function issue(service: typeof services[number]) {
    if (activeTicket) return;
    void run("issue", () => {
      const id = crypto.randomUUID();
      const time = new Date().toISOString();
      const number = `${service.prefix}-001`;
      const tracking = new URL("/prototype/sprint-2/ticket", window.location.origin);
      tracking.hash = new URLSearchParams({
        id, number, company: company.name, branch: branch.name, service: service.name, time,
      }).toString();
      const issued: Ticket = { id, number, service, time, company: company.name, branch: branch.name, trackingUrl: tracking.href, called: false };
      updateData((current) => current.tickets[branch.id] ? current : {
        ...current, tickets: { ...current.tickets, [branch.id]: issued },
      });
    }, "Nomor antrean berhasil diambil.", "Nomor antrean belum berhasil diambil. Coba lagi.");
  }

  function call() {
    if (!activeTicket) return;
    void run("call", () => {
      updateData((current) => ({ ...current, tickets: {
        ...current.tickets, [branch.id]: { ...activeTicket, called: true, calledAt: new Date().toISOString() },
      } }));
      try { window.localStorage.setItem(callKey(activeTicket.id), "called"); } catch { /* The wallboard still shows the call. */ }
    }, "Nomor antrean berhasil dipanggil.", "Panggilan belum berhasil. Coba lagi.");
  }

  const brand = <Brand company={company} detail={isOwner ? "Owner" : branch.name} />;
  const links = nav.map(({ id, label, icon: Icon }) => (
    <button type="button" key={id} onClick={() => navigate(id)}
      aria-current={id === view || (id === "branches" && view === "branch") ? "page" : undefined} aria-label={label} title={label}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span>
    </button>
  ));
  const canSwitchPublicView = isStaff || !isOwner;

  return (
    <div className={styles.app} style={{ "--accent": themes[company.theme] } as React.CSSProperties}>
      <div className={`${styles.layout} ${collapsed ? styles.collapsed : ""} ${isPublic ? styles.public : ""}`}>
        {!isPublic && <aside className={styles.sidebar}>
          {brand}
          <nav aria-label="Menu utama">{links}</nav>
          <button type="button" className={styles.collapse} aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}<span>Ciutkan sidebar</span>
          </button>
        </aside>}
        <main className={styles.main}>
          <header className={styles.top}>
            {isPublic ? brand : <div className={styles.mobileHeader}>
              {brand}
              <button className={styles.mobileMenu} type="button" aria-haspopup="dialog" aria-controls="sprint2-mobile-menu"
                aria-expanded={menuOpen} onClick={() => {
                  drawer.current?.showModal();
                  setMenuOpen(true);
                }}>
                <Menu size={20} aria-hidden="true" /> Menu
              </button>
            </div>}
            {isPublic && isStaff && <button type="button" className={styles.secondary} onClick={() => navigate("operations")}>Operasional Cabang</button>}
            {!isPublic && view !== "dashboard" && <span className={styles.badge}>Prototipe Sprint 2</span>}
          </header>
          {!isPublic && <dialog ref={drawer} id="sprint2-mobile-menu" className={styles.drawer} aria-label="Menu seluler" onClose={() => setMenuOpen(false)}>
            <div>{brand}<button type="button" aria-label="Tutup menu" onClick={() => drawer.current?.close()}><X size={22} /></button></div>
            <nav aria-label="Navigasi seluler">{links}</nav>
          </dialog>}

          {view === "dashboard" && isOwner && <>
            <section className={styles.hero}>
              <div>
                <p>{company.name} · Owner</p>
                <h1>Dashboard</h1>
                <p>Pantau kunjungan di cabang perusahaan.</p>
              </div>
              <button type="button" className={styles.secondary} onClick={() => navigate("branches")}>
                <Building2 size={18} aria-hidden="true" /> Manajemen Cabang
              </button>
            </section>
            <OwnerAnalytics data={data} />
          </>}

          {view === "branches" && isOwner && <>
            <div className={styles.heading}>
              <h1>Manajemen Cabang</h1>
              <button type="button" className={styles.primary} onClick={() => { setAdding(true); navigate("branch"); }}>
                <Plus size={19} aria-hidden="true" /> Tambah Cabang
              </button>
            </div>
            <p className={styles.muted}>Kelola identitas, kontak, dan jam operasional setiap cabang.</p>
            <ul className={`${styles.panel} ${styles.branches}`} aria-label="Daftar cabang">
              {branches.map((item) => <li key={item.id}>
                <div><strong>{item.name}</strong><small><MapPin size={14} aria-hidden="true" /> {item.location || "Lokasi belum diisi"}</small>
                  {item.address && <small>{item.address}</small>}
                  <small>Jam operasional · {item.hours || "Belum diatur"}</small>
                </div>
                <button className={styles.secondary} type="button" onClick={() => {
                  setBranchId(item.id); setAdding(false); navigate("branch");
                }}>Lihat profil<span className="sr-only"> {item.name}</span></button>
              </li>)}
            </ul>
          </>}

          {view === "company" && isOwner && <CompanyProfile company={company}
            pending={pending === "company"} save={(updated) => run("company",
              () => updateData((current) => ({ ...current, company: updated })),
              "Profil perusahaan berhasil disimpan.", "Profil perusahaan belum tersimpan. Coba lagi.")} />}
          {view === "branch" && (isOwner || isStaff) && <BranchEditor key={`${adding}-${branch.id}`}
            branch={branch} company={company.name} adding={isOwner && adding} save={saveBranch} pending={pending === "branch"}
            backLabel={isOwner ? "Manajemen Cabang" : "Operasional Cabang"}
            back={() => navigate(isOwner ? "branches" : "operations")} />}

          {view === "operations" && isStaff && <section className={styles.panel}>
            <div className={styles.pageHeading}><h1>Operasional Cabang</h1>
              <p className={styles.muted}>Pratinjau staf · akun dan akses cabang disimulasikan.</p>
            </div>
            <div className={styles.assignedBranch}>
              <div><p>Cabang yang ditugaskan</p><strong>{branch.name}</strong><small>{branch.location || "Lokasi belum diisi"}</small></div>
              <button type="button" className={styles.secondary} onClick={() => navigate("branch")}>Edit profil cabang</button>
            </div>
            <div className={styles.shortcuts}>{publicViews.map(({ id, label, icon: Icon }) =>
              <button type="button" className={styles.panel} key={id} onClick={() => navigate(id)}>
                <Icon size={21} aria-hidden="true" />{label}<ChevronRight size={18} aria-hidden="true" />
              </button>
            )}</div>
          </section>}

          {view === "ambil" && canSwitchPublicView && <section className={styles.journey}>
            {branch.location && <p className={styles.muted}>{branch.location}</p>}
            {activeTicket ? <>
              <article className={styles.receipt} data-thermal-receipt aria-labelledby="ticket-title">
                <header><p className={styles.receiptTenant}>{activeTicket.company}</p><p>{activeTicket.branch}</p></header>
                <hr />
                <h1 id="ticket-title">Tiket Antrean Anda</h1>
                <p>{activeTicket.service.name}</p>
                <strong className={styles.receiptNumber}>{activeTicket.number}</strong>
                <a href={activeTicket.trackingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Buka status tiket ${activeTicket.number}`}>
                  <QRCodeSVG value={activeTicket.trackingUrl} size={154} marginSize={4} level="M" title={`Kode QR tiket ${activeTicket.number}`} />
                </a>
                <p>Scan kode QR untuk melihat status antrean Anda.</p>
                <hr />
                <p className={styles.receiptArrival}>Waktu kedatangan</p>
                <time dateTime={activeTicket.time}>
                  {arrivalDate.format(new Date(activeTicket.time))}<span>{arrivalTime.format(new Date(activeTicket.time))} WIB</span>
                </time>
              </article>
              <div className={styles.ticketStatus}>
                <p>{activeCall ? `Silakan menuju ${activeTicket.service.counter}` : "Menunggu panggilan"}</p>
                {printerReady && <button className={styles.primary} type="button" disabled={!!pending} aria-busy={pending === "print"} onClick={() => void run("print", () => {
                  if (!printerReady) throw new Error("Printer unavailable.");
                }, "Simulasi · Tiket dikirim ke printer.", "Tiket belum terkirim. Coba lagi.")}>
                  <RequestLabel pending={pending === "print"} idle="Cetak tiket" loading="Mengirim tiket…" />
                </button>}
              </div>
            </> : <>
              <h1>Ambil Antrean</h1>
              <div className={styles.services}>
                {services.map((service) => <button key={service.prefix} type="button" disabled={!!pending} aria-busy={pending === "issue"} onClick={() => issue(service)} className={styles.panel}>
                  <TicketIcon size={24} aria-hidden="true" /><strong><RequestLabel pending={pending === "issue"} idle={`Ambil nomor ${service.name}`} loading="Mengambil nomor…" /></strong><ChevronRight size={18} aria-hidden="true" />
                </button>)}
              </div>
            </>}
            <p role="status" className={styles.printer}><Printer size={19} aria-hidden="true" /> {printerReady ? "Printer siap · simulasi" : "Printer tidak terhubung"}</p>
            <button type="button" className={styles.secondary} disabled={pending === "print"} onClick={() => { setPrinterReady(!printerReady); dismiss(); }}>
              {printerReady ? "Simulasikan printer terputus" : "Simulasikan printer siap"}
            </button>
          </section>}

          {view === "layar" && canSwitchPublicView && <section className={styles.journey}>
            {branch.location && <p className={styles.muted}>{branch.location}</p>}
            <h1>Layar Antrean</h1>
            <div className={`${styles.panel} ${styles.wallboard}`}>
              <p>Sedang dipanggil</p>
              <strong>{activeCall?.number ?? "—"}</strong>
              <h2>{activeCall?.service.counter ?? "Menunggu panggilan"}</h2>
            </div>
            {isStaff && activeTicket && !activeCall && <button className={styles.secondary} type="button" disabled={!!pending} aria-busy={pending === "call"} onClick={call}>
              <RequestLabel pending={pending === "call"} idle={`Simulasikan panggilan ${activeTicket.number}`} loading="Memanggil antrean…" />
            </button>}
          </section>}
        </main>
      </div>
      {feedback && <div className={styles.toast} data-kind={feedback.kind}>
        <p role={feedback.kind === "error" ? "alert" : "status"}>{feedback.message}</p>
        <button type="button" aria-label="Tutup notifikasi" onClick={dismiss}><X size={18} aria-hidden="true" /></button>
      </div>}
    </div>
  );
}

function PrototypeRoute() {
  const params = useSearchParams();
  const requested = params.get("view");
  const entry = requested === "branch-admin" || requested === "ambil" || requested === "layar" ? requested : "owner";
  const publicBranchId = (entry === "ambil" || entry === "layar") ? params.get("branch") || undefined : undefined;
  return <Prototype key={`${entry}:${publicBranchId ?? "default"}`} entry={entry} publicBranchId={publicBranchId} />;
}

export default function SprintTwoPrototype() {
  return <Suspense fallback={<p role="status" className={styles.loading}>Memuat prototipe…</p>}><PrototypeRoute /></Suspense>;
}
