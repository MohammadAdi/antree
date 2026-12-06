"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, Landmark, LoaderCircle } from "lucide-react";
import { addDays, dateKey, demoVisits, summarizeVisits, type Visit } from "./analytics";
import styles from "./workspace.module.css";

import type { AnalyticsLoader, AnalyticsReport, Branch, Company, CompanyTheme } from "../domain/company-profile";

export const themes: Record<CompanyTheme, string> = { Hijau: "#12624f", Biru: "#2454a1", Netral: "#484357" };
type AnalyticsData = { branches: Branch[]; tickets: Record<string, Omit<Visit, "branchId">> };

const dayLabel = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const periodLabel = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("id-ID");
const waitLabel = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

function formatWait(minutes: number | null) {
  return minutes === null ? "—" : `${waitLabel.format(minutes)} mnt`;
}

export function RequestLabel({ pending, idle, loading }: { pending: boolean; idle: string; loading: string }) {
  return pending ? <><LoaderCircle size={18} className={styles.spinner} aria-hidden="true" />{loading}</> : idle;
}

export function Brand({ company, detail }: { company: Company; detail?: string }) {
  return <div className={styles.brand}>
    <span style={{ background: themes[company.theme] }}>
      {company.logo ? <img src={company.logo} alt="" referrerPolicy="no-referrer" /> : <Landmark size={22} aria-hidden="true" />}
    </span>
    <div><strong>{company.name}</strong>{detail && <small>{detail}</small>}</div>
  </div>;
}

export function OwnerAnalytics({ data, load }: { data: AnalyticsData; load?: AnalyticsLoader }) {
  const [today] = useState(() => dateKey(new Date()));
  const [from, setFrom] = useState(() => addDays(today, -6));
  const [to, setTo] = useState(today);
  const [branchFilter, setBranchFilter] = useState("");
  const [fixtures] = useState(() => demoVisits(today));
  const presets = [{ label: "Hari ini", days: 1 }, { label: "7 hari terakhir", days: 7 }] as const;
  const selectedBranch = data.branches.find((branch) => branch.id === branchFilter);
  const tickets = load ? [] : [...fixtures, ...Object.entries(data.tickets).map(([branchId, ticket]) => ({ ...ticket, branchId }))];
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
  const [report, setReport] = useState<{ key: string; value: AnalyticsReport }>();
  const [failed, setFailed] = useState("");
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify([from, to, branchFilter, retry]);
  useEffect(() => {
    if (!load || !validPeriod) return;
    let active = true;
    void load(from, to, branchFilter).then(
      (value) => { if (active) setReport({ key: requestKey, value }); },
      () => { if (active) setFailed(requestKey); },
    );
    return () => { active = false; };
  }, [load, validPeriod, from, to, branchFilter, requestKey]);
  const live = report?.key === requestKey ? report.value : undefined;
  const shown = live ?? { ...summary, daily, branches };
  const dailyScale = Math.max(1, ...shown.daily.map(({ issued, completed }) => Math.max(issued, completed)));
  const branchScale = Math.max(1, ...shown.branches.map(({ metrics }) => metrics.issued));

  return (
    <section className={styles.analytics} aria-labelledby="visits-title">
      <div className={styles.heading}>
        <div><h2 id="visits-title">Analitik kunjungan</h2><p className={styles.muted}>Satu tiket diterbitkan dihitung sekali.</p></div>
        {!load && <span className={styles.badge}>Data simulasi</span>}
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
      {!validPeriod ? <p className={styles.formError} role="alert">Pilih periode yang valid hingga 31 hari.</p> :
        load && failed === requestKey ? <div role="alert"><p>Analitik belum dapat dimuat.</p>
          <button className={styles.secondary} type="button" onClick={() => setRetry((count) => count + 1)}>Coba lagi</button></div> :
        load && !live ? <p role="status" aria-busy="true">Memuat analitik…</p> : (
        <>
          <p className={styles.analyticsScope}>
            {selectedBranch?.name ?? "Semua cabang"} · {periodLabel.formatRange(new Date(from), new Date(to))}{load ? " · Waktu setempat cabang" : " · WIB"}
          </p>
          <div className={styles.metrics}>
            <div className={`${styles.visitTotal} ${styles.primaryMetric}`} role="status"><span>Tiket diterbitkan</span><strong>{numberLabel.format(shown.issued)}</strong></div>
            <div className={styles.visitTotal}><span>Tiket selesai</span><strong>{numberLabel.format(shown.completed)}</strong></div>
            <div className={styles.visitTotal}><span>Rata-rata tunggu</span><strong>{formatWait(shown.average)}</strong></div>
            <div className={styles.visitTotal}><span>P90 waktu tunggu</span><strong>{formatWait(shown.p90)}</strong></div>
          </div>
          <p className={styles.analyticsFootnote}>Waktu tunggu dihitung dari tiket terbit hingga dipanggil. Sampel periode ini: {numberLabel.format(shown.called)} tiket dipanggil.</p>
          {shown.issued === 0 && shown.completed === 0 && <p className={styles.empty}>Belum ada kunjungan pada periode ini.</p>}
          <div className={styles.analyticsGrid}>
            <section className={styles.chartPanel}>
              <h3>Tren harian</h3>
              <ul className={styles.legend} aria-label="Legenda tren">
                <li><span data-series="Terbit" aria-hidden="true" />Terbit</li>
                <li><span data-series="Selesai" aria-hidden="true" />Selesai</li>
              </ul>
              <ul className={styles.trendList}>{shown.daily.map(({ day, issued, completed }) => (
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
              <ul className={styles.visitBranches}>{shown.branches.map(({ id, name, metrics }) => (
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

export function CompanyProfile({ company, save, pending, api }: { api?: boolean; company: Company; save: (company: Company) => Promise<boolean>; pending: boolean }) {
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
          {api ? <label>URL logo perusahaan (opsional)<input name="logo" type="url" placeholder="https://contoh.id/logo.png"
            pattern="https://.+" maxLength={500} value={draft.logo} onChange={(event) => update("logo", event.target.value)} /></label> : <>
          <label>Logo perusahaan (opsional)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"
            aria-describedby={logoError ? "logo-error" : "logo-hint"} aria-invalid={logoError ? true : undefined}
            disabled={pending} onChange={(event) => loadLogo(event.target.files?.[0])} /></label>
          <p className={styles.hint} id="logo-hint">PNG, JPG, atau WebP hingga 2 MB.</p>
          {logoLoading && <p role="status">Memuat logo…</p>}
          {logoError && <p id="logo-error" className={styles.formError} role="alert">{logoError}</p>}</>}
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

export function BranchEditor({ branch, company, adding, save, back, backLabel, pending, api }: {
  api?: boolean; branch: Branch; company: string; adding: boolean; save: (branch: Branch) => Promise<boolean>; back: () => void; backLabel: string; pending: boolean;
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
      id: adding && !api ? crypto.randomUUID() : branch.id,
      name, location: field("location"), address: field("address"),
      phone: field("phone"), email: field("email"), hours: field("hours"), timeZone: api ? field("timeZone") : branch.timeZone,
    });
  }

  return (
    <>
      <button className={styles.back} type="button" disabled={pending} onClick={back}><ChevronLeft size={18} aria-hidden="true" /> {backLabel}</button>
      <div className={styles.pageHeading}><h1>{adding ? "Tambah Cabang" : "Profil Cabang"}</h1>
        <p className={styles.muted}>{adding ? company : [company, branch.name].filter(Boolean).join(" · ")}</p>
      </div>
      <form className={styles.formStack} onSubmit={submit} aria-busy={pending}>
        <section className={styles.panel}>
          <h2>Informasi cabang</h2>
          <label>Nama cabang<input required name="name" maxLength={70} defaultValue={adding ? "" : branch.name} /></label>
          <div className={styles.fields}>
            {inputs.map(({ key, label, type }) => <label key={key}>{label}
              <input name={key} type={type} maxLength={{ location: 100, address: 200, phone: 40, email: 254 }[key]} defaultValue={adding ? "" : branch[key]} />
            </label>)}
          </div>
          <label>Jam operasional (opsional)<input name="hours" maxLength={140} aria-describedby="hours-hint"
            placeholder="Senin–Jumat, 08.00–16.00 WIB" defaultValue={adding ? "" : branch.hours} /></label>
          <p className={styles.hint} id="hours-hint">Kosongkan jika jadwal belum diatur.</p>
          {api && <label>Zona waktu<select name="timeZone" defaultValue={branch.timeZone ?? "Asia/Jakarta"}>
            <option value="Asia/Jakarta">WIB (Jakarta)</option>
            <option value="Asia/Makassar">WITA (Makassar)</option>
            <option value="Asia/Jayapura">WIT (Jayapura)</option>
            {branch.timeZone && !["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"].includes(branch.timeZone) &&
              <option value={branch.timeZone}>{branch.timeZone}</option>}
          </select></label>}
        </section>
        {notice && <p role="alert" className={styles.formError}>{notice}</p>}
        <button className={styles.primary} type="submit" disabled={pending}>
          <RequestLabel pending={pending} idle={adding ? "Tambah Cabang" : "Simpan perubahan"} loading="Menyimpan cabang…" />
        </button>
      </form>
    </>
  );
}

