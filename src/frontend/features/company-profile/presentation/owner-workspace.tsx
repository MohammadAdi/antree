"use client";

import { Building2, ChevronLeft, ChevronRight, LayoutDashboard, Menu, Palette, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { StaffAccessError } from "../../staff-access/application/staff-access";
import { profiles } from "../infrastructure/http-profiles";
import { Brand, BranchEditor, CompanyProfile, OwnerAnalytics, themes } from "./profile-ui";
import type { Branch, Company } from "../domain/company-profile";
import styles from "./workspace.module.css";

const menu = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "company", label: "Profil Company", Icon: Palette },
  { id: "branches", label: "Manajemen Cabang", Icon: Building2 },
] as const;
type View = typeof menu[number]["id"] | "branch";
type Workspace = { company: Company; branches: Branch[] };
const blankBranch: Branch = { id: "", name: "", location: "", address: "", phone: "", email: "", hours: "" };

export function OwnerWorkspace({ onSessionExpired, signOut }: { onSessionExpired: () => void; signOut: () => void }) {
  const [workspace, setWorkspace] = useState<Workspace>();
  const [view, setView] = useState<View>("dashboard");
  const [branch, setBranch] = useState(blankBranch);
  const [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ error?: boolean; message: string }>();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const saving = useRef(false);
  const drawer = useRef<HTMLDialogElement>(null);

  const expire = useCallback((error: unknown) => {
    if (error instanceof StaffAccessError && error.status === 401) onSessionExpired();
  }, [onSessionExpired]);

  useEffect(() => {
    let active = true;
    void Promise.all([profiles.company(), profiles.branches()]).then(([company, branches]) => {
      if (active) setWorkspace({ company, branches });
    }, (error) => {
      if (!active) return;
      expire(error);
      setLoadError(true);
    });
    return () => { active = false; };
  }, [retry, expire]);

  const analytics = useCallback(async (from: string, to: string, branchId: string) => {
    try { return await profiles.analytics(from, to, branchId); }
    catch (error) { expire(error); throw error; }
  }, [expire]);

  function navigate(next: View) {
    drawer.current?.close();
    setNotice(undefined);
    setView(next);
  }

  async function save(work: () => Promise<void>, message: string) {
    if (saving.current) return false;
    saving.current = true;
    setPending(true);
    setNotice(undefined);
    try {
      await work();
      setNotice({ message });
      return true;
    } catch (error) {
      expire(error);
      setNotice({ error: true, message: error instanceof StaffAccessError && error.status === 400
        ? "Periksa kembali isian profil, lalu coba lagi." : "Perubahan belum berhasil disimpan. Coba lagi." });
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  if (!workspace) return <main className="public-content">
    <section className="panel staff-card">
      <h1>Dashboard</h1>
      {loadError ? <>
        <p className="alert" role="alert">Profil dan daftar cabang belum dapat dimuat.</p>
        <button className="button button-primary" onClick={() => { setLoadError(false); setRetry((count) => count + 1); }}>Coba lagi</button>
      </> : <p role="status" aria-busy="true">Memuat dashboard…</p>}
      <button className="button button-white" onClick={signOut}>Keluar</button>
    </section>
  </main>;

  const { company, branches } = workspace;
  const brand = <Brand company={company} detail="Owner" />;
  const links = menu.map(({ id, label, Icon }) => (
    <button type="button" key={id} aria-label={label} disabled={pending} onClick={() => navigate(id)}
      aria-current={view === id || (view === "branch" && id === "branches") ? "page" : undefined}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span>
    </button>
  ));

  return <div className={styles.app} style={{ "--accent": themes[company.theme] } as CSSProperties}>
    <div className={`${styles.layout} ${collapsed ? styles.collapsed : ""}`}>
      <aside className={styles.sidebar}>
        {brand}
        <nav aria-label="Menu utama">{links}</nav>
        <button type="button" className={styles.collapse} aria-expanded={!collapsed} aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}<span>Ciutkan sidebar</span>
        </button>
      </aside>
      <main className={styles.main}>
        <header className={styles.top}>
          <div className={styles.mobileHeader}>{brand}
            <button type="button" className={styles.mobileMenu} aria-haspopup="dialog" aria-expanded={menuOpen}
              aria-controls="owner-menu" onClick={() => { drawer.current?.showModal(); setMenuOpen(true); }}>
              <Menu size={20} aria-hidden="true" /> Menu
            </button>
          </div>
          <button type="button" className={styles.secondary} onClick={signOut}>Keluar</button>
        </header>
        <dialog ref={drawer} id="owner-menu" className={styles.drawer} aria-label="Menu seluler" onClose={() => setMenuOpen(false)}>
          <div>{brand}<button type="button" aria-label="Tutup menu" onClick={() => drawer.current?.close()}><X size={22} /></button></div>
          <nav aria-label="Navigasi seluler">{links}</nav>
        </dialog>
        {notice && <p className={styles.toast} data-kind={notice.error ? "error" : "success"} role={notice.error ? "alert" : "status"}>{notice.message}</p>}
        {view === "dashboard" && <>
          <section className={styles.hero}>
            <div><h1>Dashboard</h1><p>Pantau kunjungan di cabang perusahaan.</p></div>
            <button type="button" className={styles.secondary} onClick={() => navigate("branches")}><Building2 size={18} aria-hidden="true" /> Manajemen Cabang</button>
          </section>
          <OwnerAnalytics data={{ branches, tickets: {} }} load={analytics} />
        </>}
        {view === "company" && <CompanyProfile api company={company} pending={pending}
          save={(updated) => save(async () => {
            const saved = await profiles.saveCompany(updated);
            setWorkspace((current) => current && { ...current, company: saved });
          }, "Profil perusahaan berhasil disimpan.")} />}
        {view === "branches" && <>
          <div className={styles.heading}><h1>Manajemen Cabang</h1>
            <button className={styles.primary} type="button" onClick={() => { setBranch(blankBranch); navigate("branch"); }}>
              <Plus size={18} aria-hidden="true" /> Tambah Cabang
            </button>
          </div>
          <p className={styles.muted}>Kelola identitas, kontak, dan jam operasional setiap cabang.</p>
          {branches.length ? <ul className={`${styles.panel} ${styles.branches}`} aria-label="Daftar cabang">
            {branches.map((item) => <li key={item.id}>
              <div><strong>{item.name}</strong><small>{item.location || "Lokasi belum diisi"}</small>
                <small>Jam operasional · {item.hours || "Belum diatur"}</small></div>
              <button className={styles.secondary} type="button" onClick={() => { setBranch(item); navigate("branch"); }}>
                Lihat profil<span className="sr-only"> {item.name}</span>
              </button>
            </li>)}
          </ul> : <p className={styles.empty}>Belum ada cabang.</p>}
        </>}
        {view === "branch" && <BranchEditor api key={branch.id} company={company.name} branch={branch} adding={!branch.id}
          backLabel="Manajemen Cabang" back={() => navigate("branches")} pending={pending}
          save={(updated) => save(async () => {
            const saved = await profiles.saveOwnerBranch(updated);
            setWorkspace((current) => current && {
              ...current, branches: updated.id ? current.branches.map((item) => item.id === saved.id ? saved : item) : [...current.branches, saved],
            });
            setView("branches");
          }, "Profil cabang berhasil disimpan.")} />}
      </main>
    </div>
  </div>;
}
