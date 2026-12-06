import { QueueAccessError, QueueRegistrationUncertain, type QueueClients } from "../application/queue-ports";
import type { Branch, BranchIdentity, DisplayCall, Service, Ticket } from "../domain/queue";
import { watchQueue } from "./signalr-updates";

type ApiConfig = { origin: string; tenantId: string; branchId: string; counterId: string; trackingTicketId?: string };
type ApiCounter = { name: string; service: Service; currentTicket: Ticket | null; waitingCount: number };

class QueueHttpError extends Error {
  constructor(public readonly status: number) {
    super(`Queue API returned HTTP ${status}.`);
  }
}

export function createHttpClients({ origin, tenantId, branchId, counterId, trackingTicketId }: ApiConfig): QueueClients {
  const root = new URL(`/api/tenants/${tenantId}/branches/${branchId}`, origin).href;
  const hub = new URL("/hubs/queue", origin).href;
  const ticketKey = `antree:ticket:${root}`;
  const ticketChanged = "antree:api-ticket-changed";
  let ticketId: string | null = null;
  let registration: { serviceId: string; requestId: string } | undefined;

  async function request(path: string, method = "GET", body?: object, key?: string) {
    const headers = new Headers({ Accept: "application/json" });
    if (key) headers.set("Authorization", `Pilot ${key}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const response = await fetch(root + path, {
      method, headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(8000),
    });
    if (key && (response.status === 401 || response.status === 403)) throw new QueueAccessError();
    if (!response.ok) throw new QueueHttpError(response.status);
    return response;
  }

  async function read<T>(path: string, key?: string): Promise<T> {
    const response = await request(path, "GET", undefined, key);
    return response.json();
  }

  function getTicketId() {
    if (trackingTicketId) return trackingTicketId;
    try {
      return localStorage.getItem(ticketKey) ?? ticketId;
    } catch {
      return ticketId;
    }
  }

  function saveTicketId(value: string | null) {
    ticketId = value;
    try {
      if (value) localStorage.setItem(ticketKey, value);
      else localStorage.removeItem(ticketKey);
    } catch {
      // Retain the ticket in memory when browser storage is disabled.
    }
    window.dispatchEvent(new Event(ticketChanged));
  }

  function onTicketIdChange(refresh: () => void) {
    const onStorage = (event: StorageEvent) => { if (event.key === ticketKey) refresh(); };
    window.addEventListener(ticketChanged, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(ticketChanged, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }

  const watchDisplay = (onChange: () => void) => watchQueue(hub,
    () => ({ method: "WatchDisplay", args: [tenantId, branchId] }), onChange);

  return {
    mode: "api",
    readIdentity: () => read<BranchIdentity>("/identity"),
    customer: {
      tracking: {
        readOnly: Boolean(trackingTicketId),
        href: (ticket) => new URL(`/ambil?${new URLSearchParams({ tenant: tenantId, branch: branchId, ticket })}`, window.location.origin).href,
      },
      readBranch: () => read<Branch>(""),
      async readTicket() {
        const id = getTicketId();
        if (!id) return { ticket: null };
        try {
          return { ticket: await read<Ticket>(`/tickets/${encodeURIComponent(id)}`) };
        } catch (error) {
          if (!(error instanceof QueueHttpError) || error.status !== 404) throw error;
          if (!trackingTicketId && getTicketId() === id) saveTicketId(null);
          return { ticket: null };
        }
      },
      async register(serviceId) {
        if (trackingTicketId) throw new QueueAccessError();
        if (registration?.serviceId !== serviceId) {
          registration = { serviceId, requestId: crypto.randomUUID() };
        }
        try {
          const response = await request("/tickets", "POST", registration);
          const ticket: Ticket = await response.json();
          saveTicketId(ticket.id);
          registration = undefined;
        } catch (error) {
          if (!(error instanceof QueueHttpError) || error.status >= 500 || error.status === 408) {
            throw new QueueRegistrationUncertain();
          }
          registration = undefined;
          throw error;
        }
      },
      watchTicket: (onChange) => watchQueue(hub, () => {
        const id = getTicketId();
        return id ? { method: "WatchTicket", args: [tenantId, branchId, id] } : null;
      }, onChange, onTicketIdChange),
    },
    operator(key) {
      const path = `/counters/${counterId}`;
      let dispatchId: string | undefined;
      return {
        async read() {
          const counter = await read<ApiCounter>(path, key);
          return {
            name: counter.name, serviceName: counter.service.name,
            currentTicket: counter.currentTicket, waitingCount: counter.waitingCount,
          };
        },
        async callNext() {
          dispatchId ??= crypto.randomUUID();
          await request(`${path}/call-next`, "POST", { requestId: dispatchId }, key);
          dispatchId = undefined;
        },
        async complete(ticketId) {
          await request(`${path}/tickets/${encodeURIComponent(ticketId)}/complete`, "POST", undefined, key);
        },
        watch: watchDisplay,
      };
    },
    display: {
      async read() {
        const { currentCalls } = await read<{ currentCalls: DisplayCall[] }>("/display");
        return { calls: currentCalls };
      },
      watch: watchDisplay,
    },
  };
}
