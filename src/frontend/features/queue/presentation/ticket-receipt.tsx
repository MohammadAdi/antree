import { QRCodeSVG } from "qrcode.react";
import type { BranchIdentity, Ticket } from "../domain/queue";
import styles from "../../company-profile/presentation/workspace.module.css";

export function TicketReceipt({ ticket, serviceName, identity, href }: {
  ticket: Ticket;
  serviceName?: string;
  identity: BranchIdentity;
  href: string;
}) {
  const date = ticket.createdAt ? new Date(ticket.createdAt) : undefined;
  const options = { timeZone: identity.timeZone };
  const dateLabel = date && new Intl.DateTimeFormat("id-ID", { ...options, dateStyle: "full" }).format(date);
  const timeLabel = date && new Intl.DateTimeFormat("id-ID", { ...options, hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZoneName: "short" }).format(date);

  return <div className={styles.receipt}>
    <header><p className={styles.receiptTenant}>{identity.companyName}</p><p>{identity.branchName}</p></header>
    <hr />
    <h1 id="customer-title">Tiket Antrean Anda</h1>
    {serviceName && <p>{serviceName}</p>}
    <strong className={styles.receiptNumber}>{ticket.number}</strong>
    <a href={href} aria-label={`Buka status tiket ${ticket.number}`}>
      <QRCodeSVG value={href} size={154} marginSize={4} level="M" title={`Kode QR tiket ${ticket.number}`} />
    </a>
    <p>Pindai kode QR untuk melihat status antrean Anda.</p>
    {date && <>
      <hr />
      <p className={styles.receiptArrival}>Waktu kedatangan</p>
      <time dateTime={ticket.createdAt}>{dateLabel}<span>{timeLabel}</span></time>
    </>}
  </div>;
}
