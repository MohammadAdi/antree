import {
  BranchAdminError, type BranchAdmin, type Configuration, type Operator,
} from "../application/branch-admin";

type DemoData = Configuration & { operators: Operator[] };

const storageKey = (scope: string) => `antree:demo:branch-admin:${scope}`;

function read(scope: string): DemoData {
  const stored = localStorage.getItem(storageKey(scope));
  return stored ? JSON.parse(stored) as DemoData : { services: [], counters: [], operators: [] };
}

export function readDemoBranchConfiguration(scope: string): Configuration {
  const { services, counters } = read(scope);
  return { services, counters };
}

export function watchDemoBranchConfiguration(scope: string, onChange: () => void) {
  const key = storageKey(scope);
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(key, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(key, onChange);
  };
}

export function createDemoBranchAdmin(scope: string): BranchAdmin {
  function save(data: DemoData) {
    const key = storageKey(scope);
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event(key));
  }
  return {
    async readConfiguration() {
      return readDemoBranchConfiguration(scope);
    },
    async readOperators() {
      return read(scope).operators;
    },
    async addService({ name, prefix }) {
      const data = read(scope);
      if (data.services.some((service) => service.prefix === prefix)) throw new BranchAdminError(409);
      const service = { id: crypto.randomUUID(), name, prefix };
      data.services.push(service);
      save(data);
      return service;
    },
    async addCounter({ name, serviceId }) {
      const data = read(scope);
      if (!data.services.some((service) => service.id === serviceId)) throw new BranchAdminError(400);
      const counter = { id: crypto.randomUUID(), name, serviceId };
      data.counters.push(counter);
      save(data);
      return counter;
    },
    async grantOperator({ email, counterId }) {
      const data = read(scope);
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
      const data = read(scope);
      const operator = data.operators.find((item) => item.id === id);
      if (!operator) throw new BranchAdminError(404);
      operator.state = "revoked";
      operator.counterId = null;
      operator.counterName = null;
      save(data);
    },
  };
}
