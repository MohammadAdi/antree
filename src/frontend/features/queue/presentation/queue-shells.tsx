import Link from "next/link";
import { ArrowLeft, Building2, CircleHelp, LayoutDashboard, MapPin, Monitor, Ticket as TicketIcon } from "lucide-react";
import type { BranchIdentity } from "../domain/queue";
import type { ReactNode } from "react";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={light ? "brand brand-light" : "brand"} aria-label="Antree, dashboard operator">
      <span className="brand-icon"><TicketIcon size={21} strokeWidth={2.5} /></span>
      antree<span className="brand-dot">.</span>
    </Link>
  );
}

function Sidebar({ demo }: { demo: boolean }) {
  const links = [
    { href: "/", label: "Dashboard antrean", icon: LayoutDashboard },
    { href: "/ambil", label: "Ambil antrean", icon: TicketIcon },
    { href: "/layar", label: "Layar antrean", icon: Monitor },
    { href: "/admin", label: "Admin Cabang", icon: Building2 },
  ];
  return (
    <aside className="sidebar">
      <Brand />
      <div className="branch">
        <span className="branch-icon"><MapPin size={17} /></span>
        <div><strong>{demo ? "Cabang Menteng" : "Cabang layanan"}</strong>{demo && <small>Jakarta Pusat</small>}</div>
      </div>
      <nav aria-label="Navigasi antrean">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === "/" ? "page" : undefined}>
            <Icon size={18} /> <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="side-note"><CircleHelp size={17} /><span>{demo ? "Mode demo · data simulasi" : "Uji API lokal"}</span></div>
    </aside>
  );
}

export function OperatorShell({ demo, children }: { demo: boolean; children: ReactNode }) {
  return (
    <div className="shell">
      <Sidebar demo={demo} />
      <div className="workspace">
        <header className="topbar"><span>Operasional <b>/</b> Antrean</span><span className="environment"><i /> {demo ? "Mode demo" : "Uji API lokal"}</span></header>
        <main className="content">
          <div className="page-heading">
            <div><h1>Dashboard antrean</h1><p>Kelola antrean dan panggilan di satu tempat.</p></div>
            <Link className="button button-white" href="/layar"><Monitor size={18} /> Layar antrean</Link>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function PublicShell({ display, demo, identity, children }: { display: boolean; demo: boolean; identity?: BranchIdentity; children: ReactNode }) {
  return (
    <div className={display ? "public-shell display-shell" : "public-shell"} data-company-theme={identity?.theme}>
      <header className="public-header">
        {identity ? <div className="public-company">
          <span className="brand-icon">{identity.logoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img alt="" src={identity.logoUrl} referrerPolicy="no-referrer" />
            : <Building2 size={21} aria-hidden="true" />}</span>
          <div><strong>{identity.companyName}</strong><small>{identity.branchName}</small></div>
        </div> : <Brand light={display} />}
        {demo && <Link href="/" className="back-link"><ArrowLeft size={16} /> Dashboard</Link>}
      </header>
      <main className="public-content">{children}</main>
      {demo && <footer className="public-footer">Mode demo · Data disimpan di browser ini</footer>}
    </div>
  );
}
