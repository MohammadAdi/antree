import {
  readDemoBranchConfiguration, watchDemoBranchConfiguration,
} from "../../branch-admin/infrastructure/demo-branch-admin";
import { demoStaffSession } from "../../staff-access/infrastructure/demo-staff-access";
import type { Ticket, TicketStatus } from "../domain/queue";

type StoredTicket = Omit<Ticket, "counterName"> & { counterId: string | null; createdAt: string };
type QueueSnapshot = { tickets: StoredTicket[]; nextNumber: number };
type SavedSnapshot = { tickets: Array<Omit<StoredTicket, "serviceId" | "counterId">
  & Partial<Pick<StoredTicket, "serviceId" | "counterId">>>; nextNumber: number };

const queueKey = "antree:pilot:queue:v1";
const customerKey = "antree:pilot:customer:v1";
const changeEvent = "antree:queue-change";
const scope = `${demoStaffSession.tenantId}:${demoStaffSession.branchId}`;

const defaultService = { id: "demo-general", name: "Layanan umum", prefix: "A" };
const defaultCounter = { id: "demo-counter", name: "Loket 1", serviceId: defaultService.id };

function createFixtures(): QueueSnapshot {
  const statuses: TicketStatus[] = ["completed", "completed", "called", "waiting", "waiting", "waiting"];
  const started = Date.now() - 18 * 60_000;
  return {
    nextNumber: 7,
    tickets: statuses.map((status, index) => ({
      id: `mock-${index + 1}`,
      number: formatNumber(defaultService.prefix, index + 1),
      status,
      serviceId: defaultService.id,
      counterId: status === "waiting" ? null : defaultCounter.id,
      createdAt: new Date(started + index * 120_000).toISOString(),
    })),
  };
}

function formatNumber(prefix: string, number: number) {
  return `${prefix}-${String(number).padStart(3, "0")}`;
}

function getSnapshot(): QueueSnapshot {
  const saved = localStorage.getItem(queueKey);
  if (saved) {
    const snapshot: SavedSnapshot = JSON.parse(saved);
    return {
      ...snapshot,
      tickets: snapshot.tickets.map((ticket) => ({
        ...ticket,
        serviceId: ticket.serviceId ?? defaultService.id,
        counterId: ticket.counterId === undefined
          ? (ticket.status === "waiting" ? null : defaultCounter.id)
          : ticket.counterId,
      })),
    };
  }
  const snapshot = readDemoBranchConfiguration(scope).services.length
    ? { tickets: [], nextNumber: 1 }
    : createFixtures();
  localStorage.setItem(queueKey, JSON.stringify(snapshot));
  return snapshot;
}

function getCatalog() {
  const config = readDemoBranchConfiguration(scope);
  return {
    services: config.services.length ? config.services : [defaultService],
    counters: config.services.length ? config.counters : [defaultCounter],
  };
}

function getCounters() {
  const catalog = getCatalog();
  const counters = catalog.counters.map((counter) => ({
    ...counter, serviceName: catalog.services.find((service) => service.id === counter.serviceId)?.name ?? "",
  }));
  if (catalog.services.some((service) => service.id === defaultService.id) ||
      !getSnapshot().tickets.some((ticket) => ticket.serviceId === defaultService.id && ticket.status !== "completed")) {
    return counters;
  }
  return [...counters, { ...defaultCounter, serviceName: defaultService.name }];
}

function save(snapshot: QueueSnapshot) {
  localStorage.setItem(queueKey, JSON.stringify(snapshot));
  window.dispatchEvent(new Event(changeEvent));
}

function update(action: () => void): Promise<void> {
  if (navigator.locks) {
    return navigator.locks.request(queueKey, action);
  }
  return Promise.resolve().then(action);
}

const watchCatalog = (onChange: () => void) => watchDemoBranchConfiguration(scope, onChange);

export const mockStorage = {
  getSnapshot,
  getCatalog,
  getCounters,
  getCounterNames() {
    const names = new Map(getCatalog().counters.map((counter) => [counter.id, counter.name]));
    names.set(defaultCounter.id, defaultCounter.name);
    return names;
  },
  getCustomerTicketId: () => localStorage.getItem(customerKey),
  watchCatalog,
  subscribe(onChange: () => void) {
    const unsubscribeCatalog = watchCatalog(onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key === queueKey || event.key === customerKey || event.key === null) onChange();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(changeEvent, onChange);
    return () => {
      unsubscribeCatalog();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(changeEvent, onChange);
    };
  },
  register(serviceId: string) {
    return update(() => {
      const service = getCatalog().services.find((item) => item.id === serviceId);
      if (!service) throw new Error("Demo service is unavailable.");
      const snapshot = getSnapshot();
      const customerId = localStorage.getItem(customerKey);
      if (snapshot.tickets.some((ticket) => ticket.id === customerId && ticket.status !== "completed")) return;
      const marker = `${service.prefix}-`;
      const lastNumber = snapshot.tickets.reduce((last, ticket) =>
        ticket.number.startsWith(marker) ? Math.max(last, Number(ticket.number.slice(marker.length))) : last, 0);
      const ticket: StoredTicket = {
        id: `mock-${snapshot.nextNumber}`,
        number: formatNumber(service.prefix, lastNumber + 1),
        serviceId: service.id,
        counterId: null,
        createdAt: new Date().toISOString(),
        status: "waiting",
      };
      localStorage.setItem(customerKey, ticket.id);
      save({ tickets: [...snapshot.tickets, ticket], nextNumber: snapshot.nextNumber + 1 });
    });
  },
  callNext(counterId: string) {
    return update(() => {
      const counter = getCounters().find((item) => item.id === counterId);
      if (!counter) return;
      const snapshot = getSnapshot();
      if (snapshot.tickets.some((ticket) => ticket.status === "called" && ticket.counterId === counterId)) return;
      const next = snapshot.tickets.find((ticket) => ticket.status === "waiting" && ticket.serviceId === counter.serviceId);
      if (!next) return;
      save({
        ...snapshot,
        tickets: snapshot.tickets.map((ticket) => ticket.id === next.id
          ? { ...ticket, status: "called", counterId }
          : ticket),
      });
    });
  },
  complete(counterId: string, ticketId: string) {
    return update(() => {
      const snapshot = getSnapshot();
      if (!snapshot.tickets.some((ticket) =>
        ticket.id === ticketId && ticket.status === "called" && ticket.counterId === counterId)) return;
      save({ ...snapshot, tickets: snapshot.tickets.map((ticket) => ticket.id === ticketId ? { ...ticket, status: "completed" } : ticket) });
    });
  },
};
