"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { StaffAccessError } from "../../staff-access/application/staff-access";
import { profiles } from "../infrastructure/http-profiles";
import { BranchEditor, themes } from "./profile-ui";
import type { Branch } from "../domain/company-profile";
import styles from "./workspace.module.css";

export function AssignedBranchProfile({ back, onSessionExpired, onSaved }: {
  back: () => void;
  onSessionExpired: () => void;
  onSaved: (branch: Branch) => void;
}) {
  const [branch, setBranch] = useState<Branch>();
  const [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ error?: boolean; message: string }>();
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    void profiles.branch().then((profile) => { if (active) setBranch(profile); }, (error) => {
      if (!active) return;
      if (error instanceof StaffAccessError && error.status === 401) onSessionExpired();
      setLoadError(true);
    });
    return () => { active = false; };
  }, [onSessionExpired, retry]);

  async function save(updated: Branch) {
    if (saving.current) return false;
    saving.current = true;
    setPending(true);
    setNotice(undefined);
    try {
      const saved = await profiles.saveBranch(updated);
      setBranch(saved);
      onSaved(saved);
      setNotice({ message: "Profil cabang berhasil disimpan." });
      return true;
    } catch (error) {
      if (error instanceof StaffAccessError && error.status === 401) onSessionExpired();
      setNotice({ error: true, message: "Profil belum berhasil disimpan. Periksa isian dan coba lagi." });
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return <div className={`${styles.main} ${styles.embedded}`} style={{ "--accent": themes.Hijau } as CSSProperties}>
    {notice && <p className={styles.toast} data-kind={notice.error ? "error" : "success"} role={notice.error ? "alert" : "status"}>{notice.message}</p>}
    {branch ? <BranchEditor api branch={branch} company="" adding={false} pending={pending}
      backLabel="Pengaturan cabang" back={back} save={save} />
      : loadError ? <>
        <p className="alert" role="alert">Profil cabang belum dapat dimuat.</p>
        <button className={styles.secondary} type="button" onClick={() => { setLoadError(false); setRetry((count) => count + 1); }}>Coba lagi</button>
      </> : <p role="status" aria-busy="true">Memuat profil cabang…</p>}
  </div>;
}
