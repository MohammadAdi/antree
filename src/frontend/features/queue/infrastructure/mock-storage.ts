import type { TicketStatus } from "../domain/queue";

type StoredTicket = { id: string; number: string; status: TicketStatus; createdAt: string };
type QueueSnapshot = { tickets: StoredTicket[]; nextNumber: number };

const queueKey = "antree:pilot:queue:v1";
const customerKey = "antree:pilot:customer:v1";
const changeEvent = "antree:queue-change";

function createFixtures(): QueueSnapshot {
  const statuses: TicketStatus[] = ["completed", "completed", "called", "waiting", "waiting", "waiting"];
  const started = Date.now() - 18 * 60_000;
  return {
    nextNumber: 7,
    tickets: statuses.map((status, index) => ({
      id: `mock-${index + 1}`,
      number: formatNumber(index + 1),
      status,
      createdAt: new Date(started + index * 120_000).toISOString(),
    })),
  };
}

function formatNumber(number: number) {
  return `A-${String(number).padStart(3, "0")}`;
}

function getSnapshot(): QueueSnapshot {
  const saved = localStorage.getItem(queueKey);
  if (saved) {
    const snapshot: QueueSnapshot = JSON.parse(saved);
    return snapshot;
  }
  const snapshot = createFixtures();
  localStorage.setItem(queueKey, JSON.stringify(snapshot));
  return snapshot;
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

export const mockStorage = {
  getSnapshot,
  getCustomerTicketId: () => localStorage.getItem(customerKey),
  subscribe(onChange: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key === queueKey || event.key === customerKey || event.key === null) onChange();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(changeEvent, onChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(changeEvent, onChange);
    };
  },
  register() {
    return update(() => {
      const snapshot = getSnapshot();
      const customerId = localStorage.getItem(customerKey);
      if (snapshot.tickets.some((ticket) => ticket.id === customerId && ticket.status !== "completed")) return;
      const ticket: StoredTicket = {
        id: `mock-${snapshot.nextNumber}`,
        number: formatNumber(snapshot.nextNumber),
        createdAt: new Date().toISOString(),
        status: "waiting",
      };
      localStorage.setItem(customerKey, ticket.id);
      save({ tickets: [...snapshot.tickets, ticket], nextNumber: snapshot.nextNumber + 1 });
    });
  },
  callNext() {
    return update(() => {
      const snapshot = getSnapshot();
      if (snapshot.tickets.some((ticket) => ticket.status === "called")) return;
      const next = snapshot.tickets.find((ticket) => ticket.status === "waiting");
      if (!next) return;
      save({ ...snapshot, tickets: snapshot.tickets.map((ticket) => ticket.id === next.id ? { ...ticket, status: "called" } : ticket) });
    });
  },
  complete(ticketId: string) {
    return update(() => {
      const snapshot = getSnapshot();
      if (!snapshot.tickets.some((ticket) => ticket.id === ticketId && ticket.status === "called")) return;
      save({ ...snapshot, tickets: snapshot.tickets.map((ticket) => ticket.id === ticketId ? { ...ticket, status: "completed" } : ticket) });
    });
  },
};
