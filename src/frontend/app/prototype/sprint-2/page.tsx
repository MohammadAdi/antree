"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  Building2, ChevronLeft, ChevronRight, LayoutDashboard, Menu, Monitor,
  MapPin, Palette, Plus, Ticket as TicketIcon, X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import styles from "../../../features/company-profile/presentation/workspace.module.css";
import { arrivalDate, arrivalTime, callKey } from "./ticket-preview";
import { Brand, BranchEditor, CompanyProfile, OwnerAnalytics, RequestLabel, themes } from "../../../features/company-profile/presentation/profile-ui";

import type { Branch, Company } from "../../../features/company-profile/domain/company-profile";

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

type Action = "company" | "branch" | "issue" | "call";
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

function Prototype({ entry, publicBranchId }: { entry: Entry; publicBranchId?: string }) {
  const [view, setView] = useState<View>(entry === "owner" ? "dashboard" : entry === "branch-admin" ? "operations" : entry);
  const [collapsed, setCollapsed] = useState(false);
  const [data, updateData, ready] = useDemoData();
  const [branchId, setBranchId] = useState(initialBranches[0].id);
  const [adding, setAdding] = useState(false);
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
              </div>
            </> : <>
              <h1>Ambil Antrean</h1>
              <div className={styles.services}>
                {services.map((service) => <button key={service.prefix} type="button" disabled={!!pending} aria-busy={pending === "issue"} onClick={() => issue(service)} className={styles.panel}>
                  <TicketIcon size={24} aria-hidden="true" /><strong><RequestLabel pending={pending === "issue"} idle={`Ambil nomor ${service.name}`} loading="Mengambil nomor…" /></strong><ChevronRight size={18} aria-hidden="true" />
                </button>)}
              </div>
            </>}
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
