export type Service = { id: string; name: string; prefix: string };
export type Counter = { id: string; name: string; serviceId: string };
export type Configuration = { services: Service[]; counters: Counter[] };
export type Operator = {
  id: string;
  email: string;
  counterId: string | null;
  counterName: string | null;
  state: "invited" | "active" | "revoked" | "expired";
};
export type OperatorGrant = {
  operator: Operator;
  activationToken: string | null;
  expiresAt: string | null;
};

export interface BranchAdmin {
  readConfiguration(): Promise<Configuration>;
  readOperators(): Promise<Operator[]>;
  addService(input: Pick<Service, "name" | "prefix">): Promise<Service>;
  addCounter(input: Pick<Counter, "name" | "serviceId">): Promise<Counter>;
  grantOperator(input: { email: string; counterId: string }): Promise<OperatorGrant>;
  revokeOperator(id: string): Promise<void>;
}

export class BranchAdminError extends Error {
  constructor(readonly status: number) {
    super(`Branch administration returned HTTP ${status}.`);
  }
}
