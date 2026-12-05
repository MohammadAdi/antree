import { demoStaffSession } from "../../staff-access/infrastructure/demo-staff-access";
import type { QueueClients } from "../application/queue-ports";
import { mockStorage } from "./mock-storage";

function read() {
  const { tickets } = mockStorage.getSnapshot();
  const counterNames = mockStorage.getCounterNames();
  return tickets.map((ticket) => ({
    ...ticket, counterName: ticket.counterId ? counterNames.get(ticket.counterId) ?? null : null,
  }));
}

export const mockClients: QueueClients = {
  mode: "demo",
  customer: {
    async readBranch() {
      return { name: demoStaffSession.branchName, services: mockStorage.getCatalog().services };
    },
    async readTicket() {
      const tickets = read();
      const id = mockStorage.getCustomerTicketId();
      const ticket = tickets.find((item) => item.id === id) ?? null;
      const serviceId = ticket?.serviceId ?? mockStorage.getCatalog().services[0]?.id;
      const serviceTickets = tickets.filter((item) => item.serviceId === serviceId);
      return {
        ticket,
        currentNumber: serviceTickets.find((item) => item.status === "called")?.number,
        peopleAhead: ticket?.status === "waiting"
          ? serviceTickets.filter((item) => item.status === "waiting").findIndex((item) => item.id === ticket.id)
            + serviceTickets.filter((item) => item.status === "called").length
          : undefined,
      };
    },
    register: mockStorage.register,
    watchTicket: mockStorage.subscribe,
    watchBranch: mockStorage.watchCatalog,
  },
  demoCounters: {
    async read() { return mockStorage.getCounters(); },
    watch: mockStorage.subscribe,
  },
  operator(_, counterId = "") {
    return {
      async read() {
        const counter = mockStorage.getCounters().find((item) => item.id === counterId);
        if (!counter) throw new Error("Demo counter is unavailable.");
        const history = read().filter((ticket) => ticket.counterId === counterId ||
          (ticket.status === "waiting" && ticket.serviceId === counter.serviceId));
        return {
          name: counter.name,
          serviceName: counter.serviceName,
          currentTicket: history.find((ticket) => ticket.status === "called") ?? null,
          waitingCount: history.filter((ticket) => ticket.status === "waiting").length,
          completedCount: history.filter((ticket) => ticket.status === "completed").length,
          history,
        };
      },
      callNext: () => mockStorage.callNext(counterId),
      complete: (ticketId) => mockStorage.complete(counterId, ticketId),
      watch: mockStorage.subscribe,
    };
  },
  display: {
    async read() {
      const tickets = read();
      return {
        calls: tickets.flatMap((ticket) => ticket.status === "called" && ticket.counterName
          ? [{ number: ticket.number, counterName: ticket.counterName }]
          : []),
        upcoming: tickets.filter((ticket) => ticket.status === "waiting"),
      };
    },
    watch: mockStorage.subscribe,
  },
};
