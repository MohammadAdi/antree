import { useMemo } from "react";
import type { OperatorQueue } from "../application/queue-ports";
import { StaffAccessError } from "../../staff-access/application/staff-access";
import { useQueueAction, useQueueResource } from "./use-queue-resource";

export function StaffOperatorConsole({ create }: { create: () => OperatorQueue }) {
  const client = useMemo(create, [create]);
  const { value, error, refresh } = useQueueResource(client.read, client.watch);
  const { busy, message, run } = useQueueAction(refresh);

  if (error instanceof StaffAccessError && (error.status === 401 || error.status === 403)) {
    return <p role="alert">Akses loket tidak tersedia. Hubungi admin cabang.</p>;
  }
  if (!value) return error ? <p role="alert">Loket belum bisa dimuat. Coba lagi.</p> :
    <p role="status">Memuat loket…</p>;
  const { currentTicket, waitingCount, name, serviceName } = value;
  return (
    <div className="staff-counter-details">
      <h2>{name} · {serviceName}</h2>
      <p aria-live="polite">{waitingCount} antrean menunggu</p>
      {currentTicket && <p className="staff-counter-number" aria-live="polite">{currentTicket.number}</p>}
      {(message || !!error) && <p className="alert" role="alert">{message || "Status loket belum bisa diperbarui."}</p>}
      <div className="actions">
        <button className="button button-primary" type="button" disabled={busy || !!error || !!currentTicket || !waitingCount}
          onClick={() => void run(client.callNext)}>Panggil berikutnya</button>
        <button className="button button-white" type="button" disabled={busy || !!error || !currentTicket}
          onClick={() => { if (currentTicket) void run(() => client.complete(currentTicket.id)); }}>Selesaikan</button>
      </div>
    </div>
  );
}
