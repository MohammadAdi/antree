"use client";

import { createHttpClients } from "../features/queue/infrastructure/http-adapter";
import { mockClients } from "../features/queue/infrastructure/mock-adapter";
import { QueueExperience as QueueScreen } from "../features/queue/presentation/queue-experience";

const origin = process.env.NEXT_PUBLIC_ANTREE_API_URL;
const tenantId = process.env.NEXT_PUBLIC_ANTREE_TENANT_ID;
const branchId = process.env.NEXT_PUBLIC_ANTREE_BRANCH_ID;
const counterId = process.env.NEXT_PUBLIC_ANTREE_COUNTER_ID;

const clients = origin && tenantId && branchId && counterId
  ? createHttpClients({ origin, tenantId, branchId, counterId })
  : mockClients;
const incomplete = [origin, tenantId, branchId, counterId].some(Boolean) && clients === mockClients;

export function QueueExperience({ view }: { view: "operator" | "customer" | "display" }) {
  if (incomplete) {
    return <main className="public-content"><p className="alert" role="alert">Konfigurasi API antrean belum lengkap.</p></main>;
  }
  return <QueueScreen view={view} clients={clients} />;
}
