"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { staffMutation } from "../../features/staff-access/infrastructure/http-staff-access";

export function ActivateOperator({ api }: { api: boolean }) {
  const [token, setToken] = useState<string>();
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    setToken(/^[a-f0-9]{64}$/i.test(value) ? value : "");
  }, []);

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || submitting.current) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (password !== fields.get("confirm")) {
      setError("Kedua kata sandi harus sama.");
      return;
    }
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const result = await staffMutation("activate", { token, password });
      if (result.ok) {
        setToken("");
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        setActivated(true);
      } else {
        setError(result.status === 429 ? "Terlalu banyak percobaan. Coba lagi nanti."
          : result.status === 400 ? "Tautan aktivasi tidak valid atau sudah kedaluwarsa."
          : "Aktivasi belum berhasil. Coba lagi.");
      }
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <main className="public-content">
      <section className="panel staff-card" aria-labelledby="activation-title">
        <h1 id="activation-title">Aktivasi akun operator</h1>
        {!api ? <p>Aktivasi akun tersedia saat Antree terhubung ke API.</p>
          : activated ? <>
            <p role="status">Akun aktif. Masuk dengan email yang diberikan admin dan kata sandi yang baru dibuat.</p>
            <Link className="button button-primary" href="/operator">Masuk sebagai operator</Link>
          </> : token === undefined ? <p role="status">Memeriksa tautan…</p>
          : !token ? <p className="alert" role="alert">Tautan aktivasi tidak valid. Minta tautan baru ke admin cabang.</p>
          : <form className="staff-form" onSubmit={activate}>
            <p>Buat kata sandi yang terdiri dari minimal 12 karakter.</p>
            <label className="field">Kata sandi baru
              <input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required />
            </label>
            <label className="field">Ulangi kata sandi
              <input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required />
            </label>
            {error && <p className="alert" role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={pending}>
              {pending ? "Sedang mengaktifkan…" : "Aktifkan akun"}
            </button>
          </form>}
      </section>
    </main>
  );
}
