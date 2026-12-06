import Link from "next/link";
import { Building2, Check, ChevronRight, Copy, Layers3, Monitor, QrCode, UsersRound } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AssignedBranchProfile } from "../../company-profile/presentation/assigned-branch-profile";
import type { BranchStaffSession } from "../../staff-access/domain/staff-session";
import {
  BranchAdminError, type BranchAdmin, type Configuration, type Operator, type OperatorGrant,
} from "../application/branch-admin";
import styles from "./admin-workspace.module.css";

type View = "setup" | "services" | "counters" | "operators" | "qr" | "profile";
type Snapshot = Configuration & { operators: Operator[] };

const views = [
  { id: "setup", label: "Mulai" },
  { id: "services", label: "Layanan" },
  { id: "counters", label: "Loket" },
  { id: "operators", label: "Operator" },
  { id: "qr", label: "QR" },
] as const satisfies readonly { id: View; label: string }[];

const operatorStates = {
  active: "Aktif",
  invited: "Menunggu aktivasi",
  revoked: "Akses dicabut",
  expired: "Undangan kedaluwarsa",
} as const;

function Entry({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return (
    <li className={styles.entry}>
      <div><strong>{title}</strong><small>{detail}</small></div>
      {children}
    </li>
  );
}

function Registration({ demo, session, canRegister }: { demo: boolean; session: BranchStaffSession; canRegister: boolean }) {
  const [url, setUrl] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const query = demo ? "" : `?${new URLSearchParams({ tenant: session.tenantId, branch: session.branchId })}`;
  const href = `/ambil${query}`;

  useEffect(() => {
    setUrl(new URL(href, window.location.origin).href);
  }, [href]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Tautan disalin.");
    } catch {
      setCopyStatus("Pilih dan salin tautan dari kolom.");
    }
  }

  return (
    <section className={styles.box}>
      <div><h2>QR pendaftaran</h2><p>Pelanggan dapat mengambil nomor tanpa akun.</p></div>
      {canRegister ? (
        <>
          <div className={styles.qr}>
            {url && <QRCodeSVG value={url} size={148} marginSize={4} fgColor="#112b28" title="QR pendaftaran pelanggan" />}
          </div>
          {demo && <p>Buka tautan di profil browser yang sama untuk memakai layanan dan loket demo cabang ini.</p>}
          <label className={styles.field}>Tautan pendaftaran
            <input readOnly value={url} />
          </label>
          <div className={styles.actions}>
            <Link className="button button-primary" href={href}>Buka halaman pelanggan</Link>
            <Link className="button button-white" href={`/layar${query}`}>Buka layar antrean</Link>
            <button className="button button-white" disabled={!url} type="button" onClick={() => void copy()}>
              <Copy size={16} aria-hidden="true" /> Salin tautan
            </button>
          </div>
          <p role="status" hidden={!copyStatus}>{copyStatus}</p>
        </>
      ) : (
        <p>Tambahkan layanan untuk menyiapkan pendaftaran pelanggan.</p>
      )}
    </section>
  );
}

function ActivationLink({ grant }: { grant: OperatorGrant }) {
  const [copyStatus, setCopyStatus] = useState("");
  const link = new URL("/aktivasi", window.location.origin);
  link.hash = `token=${encodeURIComponent(grant.activationToken ?? "")}`;
  const expiry = grant.expiresAt ? new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
  }).format(new Date(grant.expiresAt)) : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.href);
      setCopyStatus("Tautan aktivasi disalin.");
    } catch {
      setCopyStatus("Pilih dan salin tautan dari kolom.");
    }
  }

  return (
    <section className={styles.invitation} aria-labelledby="branch-activation-heading">
      <h3 id="branch-activation-heading">Tautan aktivasi operator</h3>
      <p>Bagikan langsung kepada {grant.operator.email}.</p>
      {expiry && <p>Berlaku hingga {expiry} WIB.</p>}
      <label className={styles.field}>Tautan sekali pakai
        <input readOnly value={link.href} autoComplete="off" />
      </label>
      <button type="button" className="button button-white" onClick={() => void copy()}>
        <Copy size={16} aria-hidden="true" /> Salin aktivasi
      </button>
      <p role="status" hidden={!copyStatus}>{copyStatus}</p>
    </section>
  );
}

export function AdminWorkspace({ demo, session, admin, onSessionExpired }: {
  demo: boolean;
  session: BranchStaffSession;
  admin: BranchAdmin;
  onSessionExpired: () => void;
}) {
  const [branchName, setBranchName] = useState(session.branchName);
  const [view, setView] = useState<View>("setup");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [prefix, setPrefix] = useState("");
  const [status, setStatus] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [grant, setGrant] = useState<OperatorGrant | null>(null);
  const [revoke, setRevoke] = useState<Operator | null>(null);
  const mutating = useRef(false);

  useEffect(() => {
    let current = true;
    setLoadError(false);
    Promise.all([admin.readConfiguration(), admin.readOperators()]).then(
      ([configuration, operators]) => {
        if (current) setSnapshot({ ...configuration, operators });
      },
      (error: unknown) => {
        if (!current) return;
        if (error instanceof BranchAdminError && error.status === 401) onSessionExpired();
        else setLoadError(true);
      },
    );
    return () => { current = false; };
  }, [admin, onSessionExpired, retry]);

  function navigate(next: View) {
    setView(next);
    setProblem("");
    setStatus("");
    setRevoke(null);
    setGrant(null);
  }

  async function run(action: () => Promise<void>, success: string, conflict: string) {
    if (mutating.current) return;
    mutating.current = true;
    setBusy(true);
    setProblem("");
    setStatus("");
    try {
      await action();
      setStatus(success);
    } catch (error) {
      const code = error instanceof BranchAdminError ? error.status : undefined;
      if (code === 401) onSessionExpired();
      else setProblem(code === 403 ? "Akses admin untuk cabang ini tidak tersedia."
        : code === 409 ? conflict
        : code === 400 ? "Periksa kembali isian formulir."
        : "Perubahan belum tersimpan. Coba lagi.");
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  }

  function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    const servicePrefix = prefix.trim().toUpperCase();
    if (!name || !/^[A-Z0-9]{1,8}$/.test(servicePrefix)) {
      setProblem("Isi nama layanan dan awalan 1–8 huruf atau angka.");
      return;
    }
    void run(async () => {
      const service = await admin.addService({ name, prefix: servicePrefix });
      setSnapshot((current) => current && { ...current, services: [...current.services, service] });
      form.reset();
      setPrefix("");
    }, "Layanan ditambahkan.", "Awalan layanan sudah digunakan di cabang ini.");
  }

  function addCounter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    const serviceId = String(fields.get("serviceId") ?? "");
    if (!name || !serviceId) {
      setProblem("Isi nama loket dan pilih layanan.");
      return;
    }
    void run(async () => {
      const counter = await admin.addCounter({ name, serviceId });
      setSnapshot((current) => current && { ...current, counters: [...current.counters, counter] });
      form.reset();
    }, "Loket ditambahkan.", "Pengaturan loket berubah. Coba muat ulang.");
  }

  function grantOperator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const counterId = String(fields.get("counterId") ?? "");
    if (!email || !counterId) {
      setProblem("Isi email operator dan pilih loket.");
      return;
    }
    setGrant(null);
    void run(async () => {
      const result = await admin.grantOperator({ email, counterId });
      setSnapshot((current) => current && {
        ...current,
        operators: [...current.operators.filter((operator) => operator.id !== result.operator.id), result.operator],
      });
      setGrant(result.activationToken ? result : null);
      form.reset();
    }, demo ? "Akses operator demo tersimpan." : "Penugasan operator tersimpan.", "Akun operator tidak dapat ditugaskan ke loket ini.");
  }

  function revokeOperator(operator: Operator) {
    void run(async () => {
      await admin.revokeOperator(operator.id);
      setSnapshot((current) => current && {
        ...current, operators: current.operators.map((item) => item.id === operator.id
          ? { ...item, state: "revoked", counterId: null, counterName: null }
          : item),
      });
      setGrant((current) => current?.operator.id === operator.id ? null : current);
      setRevoke(null);
    }, "Akses operator dicabut.", "Akses operator sudah berubah. Coba muat ulang.");
  }

  return (
    <div className={styles.workspace}>
      <header className={styles.heading}>
        <div className="staff-branch"><Building2 size={17} aria-hidden="true" /> <strong>{branchName}</strong> <span>Admin Cabang</span></div>
        <h1 id="staff-title">Pengaturan cabang</h1>
        {demo && <p>Perubahan demo tersimpan di browser ini.</p>}
      </header>
      {loadError ? (
        <section className={styles.box}>
          <p className="alert" role="alert">Pengaturan cabang tidak dapat dimuat.</p>
          <button type="button" className="button button-primary" onClick={() => setRetry((count) => count + 1)}>Muat ulang</button>
        </section>
      ) : !snapshot ? (
        <p className={styles.box} role="status">Memuat pengaturan cabang…</p>
      ) : (
        <>
          <nav className={styles.tabs} aria-label="Pengaturan cabang">
            {views.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={view === id} disabled={busy} onClick={() => navigate(id)}>{label}</button>
            ))}
            {!demo && <button type="button" aria-pressed={view === "profile"} disabled={busy}
              onClick={() => navigate("profile")}>Profil Cabang</button>}
          </nav>
          {view === "profile" && <AssignedBranchProfile back={() => navigate("setup")}
            onSessionExpired={onSessionExpired} onSaved={(branch) => setBranchName(branch.name)} />}
          {problem && <p role="alert" className="alert">{problem}</p>}
          {status && <p role="status" className={styles.status}><Check size={16} aria-hidden="true" />{status}</p>}
          {view === "setup" && (
            <section className={styles.box}>
              <div><h2>Siapkan antrean cabang</h2><p>Mulai dari layanan, lalu buka pendaftaran pelanggan.</p></div>
              <ol className={styles.steps}>
                {([
                  ["services", "Tambah layanan", `${snapshot.services.length} layanan`, Layers3],
                  ["counters", "Atur loket", `${snapshot.counters.length} loket`, Monitor],
                  ["operators", "Beri akses operator", `${snapshot.operators.filter((operator) => operator.state === "active").length} aktif`, UsersRound],
                  ["qr", "Siapkan QR", "Pendaftaran pelanggan", QrCode],
                ] as const).map(([target, title, detail, Icon]) => (
                  <li key={target}>
                    <button type="button" onClick={() => navigate(target)}>
                      <span className={styles.stepIcon}><Icon size={18} aria-hidden="true" /></span>
                      <span><strong>{title}</strong><small>{detail}</small></span>
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {view === "services" && (
            <div className={styles.grid}>
              <section className={styles.box}>
                <h2>Tambah layanan</h2>
                <form className={styles.form} onSubmit={addService}>
                  <div className={styles.serviceFields}>
                    <label className={styles.field}>Nama layanan<input name="name" placeholder="Teller" required maxLength={100} /></label>
                    <label className={styles.field}>Awalan<input name="prefix" value={prefix}
                      onChange={(event) => setPrefix(event.target.value.toUpperCase())}
                      placeholder="B" required maxLength={8} pattern="[A-Z0-9]{1,8}" autoCapitalize="characters" /></label>
                  </div>
                  <p className={styles.number}>Contoh tiket <strong>{/^[A-Z0-9]{1,8}$/.test(prefix) ? `${prefix}-001` : "B-001"}</strong></p>
                  <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan layanan"}</button>
                </form>
              </section>
              <section className={styles.box}>
                <h2>Daftar layanan</h2>
                {snapshot.services.length > 0 ? <ul className={styles.list}>{snapshot.services.map((service) => (
                  <Entry key={service.id} title={service.name} detail={`${service.prefix}-001`} />
                ))}</ul> : <p>Belum ada layanan.</p>}
              </section>
            </div>
          )}
          {view === "counters" && (
            <div className={styles.grid}>
              <section className={styles.box}>
                <h2>Tambah loket</h2>
                {snapshot.services.length > 0 ? (
                  <form className={styles.form} onSubmit={addCounter}>
                    <label className={styles.field}>Nama loket<input name="name" placeholder="Loket Teller" required maxLength={100} /></label>
                    <div className={styles.field}>
                      <label htmlFor="branch-counter-service">Layanan</label>
                      <select id="branch-counter-service" name="serviceId" defaultValue="" required>
                        <option value="" disabled>Pilih layanan</option>
                        {snapshot.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan loket"}</button>
                  </form>
                ) : <><p>Tambahkan layanan sebelum membuat loket.</p>
                  <button type="button" className="button button-primary" onClick={() => navigate("services")}>Tambah layanan</button></>}
              </section>
              <section className={styles.box}>
                <h2>Daftar loket</h2>
                {snapshot.counters.length > 0 ? <ul className={styles.list}>{snapshot.counters.map((counter) => (
                  <Entry key={counter.id} title={counter.name}
                    detail={snapshot.services.find((service) => service.id === counter.serviceId)?.name ?? "Layanan tidak tersedia"} />
                ))}</ul> : <p>Belum ada loket.</p>}
              </section>
            </div>
          )}
          {view === "operators" && (
            <>
              <div className={styles.grid}>
                <section className={styles.box}>
                  <h2>Beri akses operator</h2>
                  {snapshot.counters.length > 0 ? (
                    <form className={styles.form} onSubmit={grantOperator}>
                      <label className={styles.field}>Email operator
                        <input type="email" name="email" placeholder="operator@contoh.id" autoComplete="off" required maxLength={254} />
                      </label>
                      <div className={styles.field}>
                        <label htmlFor="branch-operator-counter">Loket</label>
                        <select id="branch-operator-counter" name="counterId" defaultValue="" required>
                          <option value="" disabled>Pilih loket</option>
                          {snapshot.counters.map((counter) => <option key={counter.id} value={counter.id}>{counter.name}</option>)}
                        </select>
                      </div>
                      <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan akses"}</button>
                    </form>
                  ) : <><p>Buat loket sebelum menetapkan operator.</p>
                    <button type="button" className="button button-primary" onClick={() => navigate("counters")}>Tambah loket</button></>}
                </section>
                <section className={styles.box}>
                  <h2>Daftar operator</h2>
                  {snapshot.operators.length > 0 ? <ul className={styles.list}>{snapshot.operators.map((operator) => (
                    <Entry key={operator.id} title={operator.email} detail={operator.counterName
                      ? `${operator.counterName} · ${operatorStates[operator.state]}` : operatorStates[operator.state]}>
                      {operator.state !== "revoked" && <button type="button" className="button button-white"
                        aria-label={`Cabut akses ${operator.email}`} disabled={busy} onClick={() => setRevoke(operator)}>Cabut</button>}
                    </Entry>
                  ))}</ul> : <p>Belum ada operator.</p>}
                </section>
              </div>
              {!demo && grant && <ActivationLink key={grant.activationToken} grant={grant} />}
              {revoke && (
                <section className={styles.box} aria-labelledby="branch-revoke-heading">
                  <h3 id="branch-revoke-heading">Cabut akses operator?</h3>
                  <p>{revoke.email} tidak akan bisa mengakses antrean{revoke.counterName && ` di ${revoke.counterName}`}.</p>
                  <div className={styles.actions}>
                    <button type="button" className="button button-white" disabled={busy} onClick={() => setRevoke(null)}>Batal</button>
                    <button type="button" className="button button-primary" disabled={busy}
                      onClick={() => revokeOperator(revoke)}>Cabut akses</button>
                  </div>
                </section>
              )}
              <Link className="text-link" href={demo ? "/" : "/operator"}>Buka konsol operator <ChevronRight size={15} aria-hidden="true" /></Link>
            </>
          )}
          {view === "qr" && <Registration demo={demo} session={session} canRegister={snapshot.services.length > 0} />}
        </>
      )}
    </div>
  );
}
