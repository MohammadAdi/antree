export type TicketStatus = "waiting" | "called" | "completed";

export type Ticket = {
  id: string;
  number: string;
  status: TicketStatus;
  createdAt: string;
};

export type QueueSnapshot = {
  tickets: Ticket[];
  nextNumber: number;
};

export interface QueueAdapter {
  getSnapshot(): QueueSnapshot;
  subscribe(onChange: () => void): () => void;
  getCustomerTicketId(): string | null;
  register(): Promise<void>;
  callNext(): Promise<void>;
  complete(ticketId: string): Promise<void>;
}

export function getQueueSummary(snapshot: QueueSnapshot) {
  const current = snapshot.tickets.find((ticket) => ticket.status === "called");
  const waiting = snapshot.tickets.filter((ticket) => ticket.status === "waiting");
  const completedCount = snapshot.tickets.filter((ticket) => ticket.status === "completed").length;
  return { current, waiting, completedCount };
}
