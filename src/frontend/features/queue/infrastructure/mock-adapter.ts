import type { QueueClients } from "../application/queue-ports";
import { mockStorage } from "./mock-storage";

const service = { id: "demo-general", name: "Layanan umum", prefix: "A" };
const branch = { name: "Cabang Menteng", services: [service] };
const counter = "Loket 1";

function read() {
  const { tickets } = mockStorage.getSnapshot();
  const mapped = tickets.map((ticket) => ({
    ...ticket,
    serviceId: service.id,
    counterName: ticket.status === "waiting" ? null : counter,
  }));
  return {
    tickets: mapped,
    current: mapped.find((ticket) => ticket.status === "called") ?? null,
    waiting: mapped.filter((ticket) => ticket.status === "waiting"),
  };
}

export const mockClients: QueueClients = {
  mode: "demo",
  customer: {
    async readBranch() {
      return branch;
    },
    async readTicket() {
      const { tickets, current, waiting } = read();
      const id = mockStorage.getCustomerTicketId();
      const ticket = tickets.find((item) => item.id === id) ?? null;
      return {
        ticket,
        currentNumber: current?.number,
        peopleAhead: ticket?.status === "waiting"
          ? waiting.findIndex((item) => item.id === ticket.id) + (current ? 1 : 0)
          : undefined,
      };
    },
    register: mockStorage.register,
    watchTicket: mockStorage.subscribe,
  },
  operator() {
    return {
      async read() {
        const { tickets, current, waiting } = read();
        return {
          name: counter,
          serviceName: service.name,
          currentTicket: current,
          waitingCount: waiting.length,
          completedCount: tickets.filter((ticket) => ticket.status === "completed").length,
          history: tickets,
        };
      },
      callNext: mockStorage.callNext,
      complete: mockStorage.complete,
      watch: mockStorage.subscribe,
    };
  },
  display: {
    async read() {
      const { current, waiting } = read();
      return {
        calls: current ? [{ number: current.number, counterName: counter }] : [],
        upcoming: waiting,
      };
    },
    watch: mockStorage.subscribe,
  },
};
