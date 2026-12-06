export type TicketStatus = "waiting" | "called" | "completed";

export type Ticket = {
  id: string;
  number: string;
  status: TicketStatus;
  serviceId: string;
  counterName: string | null;
  createdAt?: string;
};

export type Service = { id: string; name: string; prefix: string };
export type BranchIdentity = { companyName: string; logoUrl: string; theme: "green" | "blue" | "neutral"; branchName: string; timeZone: string };
export type Branch = { name: string; services: Service[] };
export type DisplayCall = { number: string; counterName: string };
