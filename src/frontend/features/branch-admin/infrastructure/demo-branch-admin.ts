import {
  BranchAdminError, type BranchAdmin, type Configuration, type Operator,
} from "../application/branch-admin";

type DemoData = Configuration & { operators: Operator[] };

export function createDemoBranchAdmin(scope: string): BranchAdmin {
  const key = `antree:demo:branch-admin:${scope}`;

  function read(): DemoData {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as DemoData : { services: [], counters: [], operators: [] };
  }

  function save(data: DemoData) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  return {
    async readConfiguration() {
      const { services, counters } = read();
      return { services, counters };
    },
    async readOperators() {
      return read().operators;
    },
    async addService({ name, prefix }) {
      const data = read();
      if (data.services.some((service) => service.prefix === prefix)) throw new BranchAdminError(409);
      const service = { id: crypto.randomUUID(), name, prefix };
      data.services.push(service);
      save(data);
      return service;
    },
    async addCounter({ name, serviceId }) {
      const data = read();
      if (!data.services.some((service) => service.id === serviceId)) throw new BranchAdminError(400);
      const counter = { id: crypto.randomUUID(), name, serviceId };
      data.counters.push(counter);
      save(data);
      return counter;
    },
    async grantOperator({ email, counterId }) {
      const data = read();
      const counter = data.counters.find((item) => item.id === counterId);
      if (!counter) throw new BranchAdminError(400);
      const existing = data.operators.find((item) => item.email.toLowerCase() === email.toLowerCase());
      const operator: Operator = {
        id: existing?.id ?? crypto.randomUUID(),
        email,
        counterId,
        counterName: counter.name,
        state: "active",
      };
      data.operators = data.operators.filter((item) => item.id !== operator.id);
      data.operators.push(operator);
      save(data);
      return { operator, activationToken: null, expiresAt: null };
    },
    async revokeOperator(id) {
      const data = read();
      const operator = data.operators.find((item) => item.id === id);
      if (!operator) throw new BranchAdminError(404);
      operator.state = "revoked";
      operator.counterId = null;
      operator.counterName = null;
      save(data);
    },
  };
}
