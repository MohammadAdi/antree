import Link from "next/link";
import { ArrowLeft, Building2, Ticket } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { StaffAccessError, type StaffAccess, type StaffCredentials } from "../application/staff-access";
import type { BranchStaffSession, OwnerSession, StaffSession } from "../domain/staff-session";

export function StaffScreen({
  demo, access, audience = "admin", adminContent, operatorContent, ownerContent,
}: {
  demo: boolean;
  access: StaffAccess;
  audience?: "admin" | "operator";
  ownerContent?: (session: OwnerSession, onSessionExpired: () => void, signOut: () => void) => ReactNode;
  adminContent?: (session: BranchStaffSession, onSessionExpired: () => void) => ReactNode;
  operatorContent?: (session: BranchStaffSession) => ReactNode;
}) {
  const [session, setSession] = useState<StaffSession | null>();
  const [sessionError, setSessionError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [action, setAction] = useState<"sign-in" | "sign-out" | null>(null);
  const [error, setError] = useState("");
  const activeAction = useRef(false);
  const password = useRef<HTMLInputElement>(null);
  const clearSession = useCallback(() => setSession(null), []);

  useEffect(() => {
    let active = true;
    let generation = 0;

    async function restore() {
      if (activeAction.current) return;
      const attempt = ++generation;
      setSessionError(false);
      setSession(undefined);
      try {
        const result = await access.readSession();
        if (active && attempt === generation) {
          setSession(result);
        }
      } catch {
        if (active && attempt === generation) setSessionError(true);
      }
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) void restore();
    }

    void restore();
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [access, retry]);

  async function signIn(credentials: StaffCredentials) {
    if (activeAction.current) return;
    activeAction.current = true;
    setAction("sign-in");
    setError("");
    try {
      setSession(await access.signIn(credentials));
    } catch (failure) {
      if (password.current) password.current.value = "";
      const status = failure instanceof StaffAccessError ? failure.status : undefined;
      setError(status === 401 ? "Email atau kata sandi salah. Coba lagi."
        : status === 429 ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
        : status === 400 ? "Periksa email dan kata sandi, lalu coba lagi."
        : "Koneksi bermasalah. Coba lagi.");
      requestAnimationFrame(() => password.current?.focus());
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void signIn({ email: String(fields.get("email") ?? "").trim(), password: String(fields.get("password") ?? "") });
  }

  async function signOut() {
    if (activeAction.current) return;
    activeAction.current = true;
    setAction("sign-out");
    setError("");
    try {
      await access.signOut();
      setSession(null);
    } catch {
      setError("Belum berhasil keluar. Coba lagi.");
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }

  if (session?.role === "owner" && audience === "admin" && ownerContent && !sessionError && action !== "sign-out") {
    return <>{error && <p className="alert" role="alert">{error}</p>}{ownerContent(session, clearSession, () => void signOut())}</>;
  }

  const canManage = session?.role === "branchAdmin" && audience === "admin";
  const canOperate = session?.role === "operator" && audience === "operator";
  const content = session && !sessionError && action !== "sign-out"
    ? canManage ? adminContent?.(session, clearSession)
      : canOperate ? operatorContent?.(session)
      : undefined
    : undefined;
  return (
    <div className="public-shell staff-shell">
      <header className="public-header">
        <Link href="/" className="brand" aria-label="Antree, dashboard antrean">
          <span className="brand-icon"><Ticket size={21} /></span>antree<span className="brand-dot">.</span>
        </Link>
        {session
          ? <button className="button button-white" disabled={action !== null} onClick={() => void signOut()}>
              {action === "sign-out" ? "Sedang keluar…" : "Keluar"}
            </button>
          : <Link className="back-link" href="/"><ArrowLeft size={16} /> Dashboard</Link>}
      </header>
      <main className="public-content">
        {content && error && <p className="alert" role="alert">{error}</p>}
        {content ?? <section className="panel staff-card" aria-labelledby="staff-title" aria-busy={action !== null}>
          {demo && <span className="environment"><i /> Mode demo</span>}
          {error && <p className="alert" role="alert">{error}</p>}
          {sessionError ? (
            <>
              <h1 id="staff-title">Akses staf</h1>
              <p className="alert" role="alert">Sesi belum bisa diperiksa. Coba lagi.</p>
              <button className="button button-primary" onClick={() => setRetry((count) => count + 1)}>Coba lagi</button>
            </>
          ) : session === undefined || action === "sign-out" ? (
            <>
              <h1 id="staff-title">Akses staf</h1>
              <p role="status">{action === "sign-out" ? "Sedang keluar…" : "Memeriksa sesi…"}</p>
            </>
          ) : session === null ? (
            <>
              <h1 id="staff-title">{audience === "operator" ? "Masuk sebagai operator" : "Masuk ke Antree"}</h1>
              {demo ? (
                <button className="button button-primary" disabled={action !== null}
                  onClick={() => void signIn({ email: "", password: "" })}>
                  {action ? "Sedang masuk…" : "Masuk sebagai admin demo"}
                </button>
              ) : (
                <>
                  <p>Gunakan akun staf yang sudah dibuat.</p>
                  <form className="staff-form" onSubmit={submit}>
                    <label className="field" htmlFor="staff-email">Email
                      <input id="staff-email" name="email" type="email" autoComplete="username" required maxLength={254} />
                    </label>
                    <label className="field" htmlFor="staff-password">Kata sandi
                      <input id="staff-password" ref={password} name="password" type="password"
                        autoComplete="current-password" required maxLength={1024} />
                    </label>
                    <button className="button button-primary" type="submit" disabled={action !== null}>
                      {action ? "Sedang masuk…" : "Masuk"}
                    </button>
                  </form>
                </>
              )}
            </>
          ) : canManage ? (
            <>
              <div className="staff-branch"><Building2 size={17} /> <strong>{session.branchName}</strong> <span>Admin Cabang</span></div>
              <h1 id="staff-title">Pengaturan cabang</h1>
              <p>Pengaturan layanan dan loket belum tersedia.</p>
            </>
          ) : (
            <>
              <h1 id="staff-title">Akses tidak tersedia</h1>
              <p>Hubungi pengelola akun untuk memeriksa akses Anda.</p>
            </>
          )}
        </section>}
      </main>
    </div>
  );
}
