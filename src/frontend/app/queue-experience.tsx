"use client";

import { useMemo } from "react";
import { createHttpClients } from "../features/queue/infrastructure/http-adapter";
import { mockClients } from "../features/queue/infrastructure/mock-adapter";
import { QueueExperience as QueueScreen } from "../features/queue/presentation/queue-experience";
import type { PublicQueueScope } from "./public-queue-scope";

const origin = process.env.NEXT_PUBLIC_ANTREE_API_URL;
const defaultTenantId = process.env.NEXT_PUBLIC_ANTREE_TENANT_ID;
const defaultBranchId = process.env.NEXT_PUBLIC_ANTREE_BRANCH_ID;
const defaultCounterId = process.env.NEXT_PUBLIC_ANTREE_COUNTER_ID;

export function QueueExperience({ view, scope }: {
  view: "operator" | "customer" | "display";
  scope?: PublicQueueScope | null;
}) {
  const tenantId = scope?.tenantId ?? defaultTenantId;
  const branchId = scope?.branchId ?? defaultBranchId;
  const trackingTicketId = view === "customer" ? scope?.ticketId : undefined;
  const counterId = view === "operator" ? defaultCounterId : "";
  const clients = useMemo(() => origin && tenantId && branchId && counterId !== undefined
    ? createHttpClients({ origin, tenantId, branchId, counterId, trackingTicketId })
    : mockClients, [tenantId, branchId, counterId, trackingTicketId]);

  if (scope === null) {
    return <main className="public-content"><p className="alert" role="alert">Tautan cabang tidak valid.</p></main>;
  }
  if ((scope || [origin, defaultTenantId, defaultBranchId, defaultCounterId].some(Boolean)) && clients === mockClients) {
    return <main className="public-content"><p className="alert" role="alert">Konfigurasi API antrean belum lengkap.</p></main>;
  }
  return <QueueScreen key={`${tenantId}:${branchId}:${trackingTicketId}`} view={view} clients={clients} />;
}
