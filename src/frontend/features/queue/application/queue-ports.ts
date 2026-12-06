import type { Branch, BranchIdentity, DisplayCall, Ticket } from "../domain/queue";

export type CustomerSnapshot = {
  ticket: Ticket | null;
  peopleAhead?: number;
  currentNumber?: string;
};

export type OperatorSnapshot = {
  name: string;
  serviceName: string;
  currentTicket: Ticket | null;
  waitingCount: number;
  completedCount?: number;
  history?: Array<Ticket & { createdAt: string }>;
};

export type DisplaySnapshot = {
  calls: DisplayCall[];
  upcoming?: Array<{ id: string; number: string }>;
};

type Watch = (onChange: () => void) => () => void;

export interface CustomerQueue {
  tracking?: { readOnly: boolean; href: (ticketId: string) => string };
  readBranch(): Promise<Branch>;
  readTicket(): Promise<CustomerSnapshot>;
  register(serviceId: string): Promise<void>;
  watchTicket: Watch;
  watchBranch?: Watch;
}

export interface OperatorQueue {
  read(): Promise<OperatorSnapshot>;
  callNext(): Promise<void>;
  complete(ticketId: string): Promise<void>;
  watch: Watch;
}

export interface QueueClients {
  mode: "demo" | "api";
  customer: CustomerQueue;
  readIdentity?: () => Promise<BranchIdentity>;
  operator(credential: string, counterId?: string): OperatorQueue;
  demoCounters?: { read(): Promise<Array<{ id: string; name: string; serviceName: string }>>; watch: Watch };
  display: { read(): Promise<DisplaySnapshot>; watch: Watch };
}

export class QueueAccessError extends Error {}
export class QueueRegistrationUncertain extends Error {}
