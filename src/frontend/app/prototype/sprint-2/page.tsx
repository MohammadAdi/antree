"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  Building2, Check, ChevronLeft, ChevronRight, Landmark, LayoutDashboard, Menu, Monitor,
  Clock3, MapPin, Palette, Plus, Printer, Ticket as TicketIcon, X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import styles from "./prototype.module.css";
import { arrivalDate, arrivalTime, callKey } from "./ticket-preview";

const themes = { Hijau: "#12624f", Biru: "#2454a1", Netral: "#484357" };
const services = [{ name: "CS", prefix: "A", counter: "Loket CS" }, { name: "Teller", prefix: "B", counter: "Loket Teller" }];
const initialBranches = [
  { name: "Cabang Menteng", location: "Jakarta Pusat", address: "Jalan Contoh Menteng No. 1", phone: "", email: "menteng@example.invalid", hours: "Senin–Jumat, 08.00–16.00 WIB" },
  { name: "Cabang Kemang", location: "Jakarta Selatan", address: "Jalan Contoh Kemang No. 2", phone: "", email: "kemang@example.invalid", hours: "Senin–Jumat, 08.00–16.00 WIB" },
];
const staffViews = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "company", label: "Profil Company", icon: Palette },
  { id: "branches", label: "Manajemen Cabang", icon: Building2 },
] as const;
const publicViews = [
  { id: "ambil", label: "Ambil Antrean", icon: TicketIcon },
  { id: "layar", label: "Layar Antrean", icon: Monitor },
] as const;
type View = typeof staffViews[number]["id"] | typeof publicViews[number]["id"] | "branch";
type Ticket = {
  id: string;
  number: string;
  service: typeof services[number];
  time: Date;
  company: string;
  branch: string;
  trackingUrl: string;
  called: boolean;
};

export default function SprintTwoPrototype() {
  const [view, setView] = useState<View>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [company, setCompany] = useState("Bank Contoh");
  const [theme, setTheme] = useState<keyof typeof themes>("Hijau");
  const [branches, setBranches] = useState(initialBranches);
  const [branchId, setBranchId] = useState(0);
  const [adding, setAdding] = useState(false);
  const [demoTickets, setDemoTickets] = useState<Record<number, Ticket>>({});
  const [logo, setLogo] = useState("");
  const [printerReady, setPrinterReady] = useState(false);
  const [notice, setNotice] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const branch = branches[branchId];
  const activeTicket = demoTickets[branchId];
  const activeCall = activeTicket?.called ? activeTicket : undefined;
  const isPublic = view === "ambil" || view === "layar";

  function navigate(next: View) {
    setView(next);
    setNotice("");
    drawer.current?.close();
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const name = field("name");
    if (!name) {
      setNotice("Nama wajib diisi.");
      return;
    }
    if (view === "company") {
      setCompany(name);
      setTheme(data.get("theme") as keyof typeof themes);
      const file = data.get("logo");
      if (file instanceof File && file.size > 0 && file.size <= 2_000_000 && /^image\/(png|jpeg|webp)$/.test(file.type)) {
        const reader = new FileReader();
        reader.onload = () => setLogo(String(reader.result));
        reader.readAsDataURL(file);
      }
    } else {
      const updated = {
        name, location: field("location"), address: field("address"), phone: field("phone"), email: field("email"), hours: field("hours"),
      };
      setBranches(adding ? [...branches, updated] : branches.map((item, index) => index === branchId ? updated : item));
      if (adding) {
        setBranchId(branches.length);
        setAdding(false);
      }
    }
    setNotice("Pengaturan demo disimpan.");
  }

  function issue(service: typeof services[number]) {
    if (activeTicket) return;
    const id = crypto.randomUUID();
    const time = new Date();
    const number = `${service.prefix}-001`;
    const tracking = new URL("/prototype/sprint-2/ticket", window.location.origin);
    tracking.hash = new URLSearchParams({
      id, number, company, branch: branch.name, service: service.name, time: time.toISOString(),
    }).toString();
    const issued: Ticket = { id, number, service, time, company, branch: branch.name, trackingUrl: tracking.href, called: false };
    setDemoTickets((current) => current[branchId] ? current : { ...current, [branchId]: issued });
    setNotice("");
  }

  const brand = <div className={styles.brand}><span>{logo ? <img src={logo} alt="" /> : <Landmark size={22} />}</span><div><strong>{company}</strong><small>{branch.name}</small></div></div>;
  const links = [...staffViews, ...publicViews].map(({ id, label, icon: Icon }) => (
    <button type="button" key={id} onClick={() => navigate(id)}
      aria-current={id === view || (id === "branches" && view === "branch") ? "page" : undefined} aria-label={label} title={label}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span>
    </button>
  ));
  const meta = <p className={styles.muted}>{branch.location || branch.name}</p>;
  const waiting = Object.values(demoTickets).filter((item) => !item.called).length;
  const total = Object.keys(demoTickets).length;
  const statistics = [
    { title: "Total cabang", value: branches.length, icon: Building2 },
    { title: "Tiket diterbitkan", value: total, icon: TicketIcon },
    { title: "Menunggu panggilan", value: waiting, icon: Clock3 },
    { title: "Sedang dipanggil", value: total - waiting, icon: Monitor },
  ];
  const branchFields = [
    { key: "location", label: "Kota atau wilayah", type: "text" },
    { key: "address", label: "Alamat lengkap", type: "text" },
    { key: "phone", label: "Telepon cabang", type: "tel" },
    { key: "email", label: "Email cabang", type: "email" },
    { key: "hours", label: "Jam operasional", type: "text" },
  ] as const;

  return (
    <div className={styles.app} style={{ "--accent": themes[theme] } as React.CSSProperties}>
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
            {isPublic ? brand : <button className={styles.mobileMenu} type="button" onClick={() => drawer.current?.showModal()}>
              <Menu size={20} /> Menu
            </button>}
            {isPublic && <button type="button" className={styles.secondary} onClick={() => navigate("dashboard")}>Dashboard</button>}
            {!isPublic && <span className={styles.badge}>Prototipe Sprint 2</span>}
          </header>
          <dialog ref={drawer} className={styles.drawer}>
            <div>{brand}<button type="button" aria-label="Tutup menu" onClick={() => drawer.current?.close()}><X size={22} /></button></div>
            <nav aria-label="Menu seluler">{links}</nav>
          </dialog>

          {view === "dashboard" && <>
            <section className={styles.hero}>
              <div>
                <p>{company} · Owner</p>
                <h1>Dashboard</h1>
                <p>Kelola cabang dan pantau aktivitas antrean perusahaan dalam satu tempat.</p>
              </div>
              <button type="button" className={styles.secondary} onClick={() => navigate("branches")}>
                <Building2 size={18} /> Manajemen Cabang
              </button>
            </section>
            <section aria-label="Ringkasan operasional" className={styles.statistics}>
              {statistics.map(({ title, value, icon: Icon }) => <div className={styles.statistic} key={title}>
                <Icon size={20} aria-hidden="true" /><span>{title}</span><strong>{value}</strong>
              </div>)}
            </section>
            <section className={styles.panel}>
              <div className={styles.heading}>
                <div><h2>Operasional Cabang</h2><p className={styles.muted}>Pilih cabang untuk membuka halaman antrean.</p></div>
              </div>
              <label>Cabang yang ditampilkan
                <select value={branchId} onChange={(event) => setBranchId(Number(event.target.value))}>
                  {branches.map((item, index) => <option value={index} key={index}>{item.name}</option>)}
                </select>
              </label>
              <div className={styles.shortcuts}>{publicViews.map(({ id, label, icon: Icon }) =>
                <button type="button" className={styles.panel} key={id} onClick={() => navigate(id)}>
                  <Icon size={21} aria-hidden="true" />{label}<ChevronRight size={18} aria-hidden="true" />
                </button>
              )}</div>
            </section>
          </>}

          {view === "branches" && <>
            <div className={styles.heading}>
              <h1>Manajemen Cabang</h1>
              <button type="button" className={styles.primary} onClick={() => { setAdding(true); navigate("branch"); }}>
                <Plus size={19} /> Tambah Cabang
              </button>
            </div>
            <p className={styles.muted}>Kelola identitas, kontak, dan jam operasional setiap cabang.</p>
            <ul className={`${styles.panel} ${styles.branches}`} aria-label="Daftar cabang">
              {branches.map((item, index) => <li key={index}>
                <div><strong>{item.name}</strong><small><MapPin size={14} aria-hidden="true" /> {item.location || "Lokasi belum diisi"}</small>
                  {item.address && <small>{item.address}</small>}
                </div>
                <button className={styles.secondary} type="button" onClick={() => {
                  setBranchId(index); setAdding(false); navigate("branch");
                }}>Lihat profil<span className="sr-only"> {item.name}</span></button>
              </li>)}
            </ul>
          </>}

          {(view === "company" || view === "branch") && <>
            {view === "branch" && <button className={styles.back} type="button" onClick={() => navigate("branches")}>
              <ChevronLeft size={18} aria-hidden="true" /> Manajemen Cabang
            </button>}
            <h1>{view === "company" ? "Profil Company" : adding ? "Tambah Cabang" : "Profil Cabang"}</h1>
            <p className={styles.muted}>{view === "branch" && !adding ? `${company} · ${branch.name}` : company}</p>
            <form key={`${view}-${adding}-${branchId}`} className={styles.panel} onSubmit={saveProfile}>
              <h2>{view === "company" ? "Identitas Perusahaan" : "Informasi Cabang"}</h2>
              <label>{view === "company" ? "Nama perusahaan" : "Nama cabang"}
                <input required name="name" maxLength={70} defaultValue={view === "company" ? company : adding ? "" : branch.name} />
              </label>
              {view === "company" ? <>
                <label>Logo perusahaan (opsional)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" /></label>
                <label>Tema<select name="theme" defaultValue={theme}>
                  {Object.keys(themes).map((option) => <option key={option}>{option}</option>)}
                </select></label>
              </> : <div className={styles.fields}>
                {branchFields.map(({ key, label, type }) => <label key={key}>{label}
                  <input name={key} type={type} maxLength={140} defaultValue={adding ? "" : branch[key]} />
                </label>)}
              </div>}
              {notice && <p role="status" className={styles.muted}>{notice}</p>}
              <button className={styles.primary} type="submit">{adding ? "Tambah Cabang" : "Simpan perubahan"}</button>
            </form>
          </>}

          {view === "ambil" && <section className={styles.journey}>
            {meta}
            {activeTicket ? <>
              <article className={styles.receipt} data-thermal-receipt aria-labelledby="ticket-title">
                <header>
                  <p className={styles.receiptTenant}>{activeTicket.company}</p>
                  <p>{activeTicket.branch}</p>
                </header>
                <hr />
                <h1 id="ticket-title">Tiket Antrean Anda</h1>
                <p>{activeTicket.service.name}</p>
                <strong className={styles.receiptNumber}>{activeTicket.number}</strong>
                <a href={activeTicket.trackingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Buka status tiket ${activeTicket.number}`}>
                  <QRCodeSVG value={activeTicket.trackingUrl} size={154} marginSize={4} level="M"
                    title={`Kode QR tiket ${activeTicket.number}`} />
                </a>
                <p>Scan kode QR untuk melihat status antrean Anda.</p>
                <hr />
                <p className={styles.receiptArrival}>Waktu kedatangan</p>
                <time dateTime={activeTicket.time.toISOString()}>
                  {arrivalDate.format(activeTicket.time)}
                  <span>{arrivalTime.format(activeTicket.time)} WIB</span>
                </time>
              </article>
              <div className={styles.ticketStatus}>
                <p>{activeCall ? `Silakan menuju ${activeTicket.service.counter}` : "Menunggu panggilan"}</p>
                {printerReady && <button className={styles.primary} type="button" onClick={() => setNotice("Simulasi · Tiket dikirim ke printer")}>
                  <Printer size={18} /> Cetak tiket
                </button>}
              </div>
            </> : <>
              <h1>Ambil Antrean</h1>
              <div className={styles.services}>
                {services.map((service) => <button key={service.prefix} type="button" onClick={() => issue(service)} className={styles.panel}>
                  <TicketIcon size={24} /><strong>Ambil nomor {service.name}</strong><ChevronRight size={18} />
                </button>)}
              </div>
            </>}
            <p role="status" className={styles.printer}><Printer size={19} /> {notice || (printerReady ? "Printer siap · simulasi" : "Printer tidak terhubung")}</p>
            <button type="button" className={styles.secondary} onClick={() => { setPrinterReady(!printerReady); setNotice(""); }}>
              {printerReady ? "Simulasikan printer terputus" : "Simulasikan printer siap"}
            </button>
          </section>}

          {view === "layar" && <section className={styles.journey}>
            <h1>Layar Antrean</h1>
            <div className={`${styles.panel} ${styles.wallboard}`}>
              <p>Sedang dipanggil</p>
              <strong>{activeCall?.number ?? "—"}</strong>
              <h2>{activeCall?.service.counter ?? "Menunggu panggilan"}</h2>
            </div>
            {activeTicket && !activeCall && <button className={styles.secondary} type="button" onClick={() => {
              setDemoTickets((current) => ({ ...current, [branchId]: { ...activeTicket, called: true } }));
              try { localStorage.setItem(callKey(activeTicket.id), "called"); } catch { /* The open demo still shows the call. */ }
            }}>
              <Check size={18} /> Simulasikan panggilan {activeTicket.number}
            </button>}
          </section>}
        </main>
      </div>
    </div>
  );
}
