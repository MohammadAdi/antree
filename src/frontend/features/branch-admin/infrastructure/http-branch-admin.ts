import {
  BranchAdminError, type BranchAdmin, type Configuration, type Counter, type Operator,
  type OperatorGrant, type Service,
} from "../application/branch-admin";

async function request(action: string, init?: RequestInit) {
  const response = await fetch(`/api/staff/${action}`, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new BranchAdminError(response.status);
  return response;
}

async function mutate(action: string, method: "POST" | "DELETE", input?: object) {
  const csrf = await request("antiforgery");
  const { requestToken } = await csrf.json() as { requestToken: string };
  const headers = new Headers({ "X-CSRF-TOKEN": requestToken });
  if (input !== undefined) headers.set("Content-Type", "application/json");
  return request(action, { method, headers, body: input === undefined ? undefined : JSON.stringify(input) });
}

export const httpBranchAdmin: BranchAdmin = {
  async readConfiguration() {
    return (await request("admin/configuration")).json() as Promise<Configuration>;
  },
  async readOperators() {
    return (await request("admin/operators")).json() as Promise<Operator[]>;
  },
  async addService(input) {
    return (await mutate("admin/services", "POST", input)).json() as Promise<Service>;
  },
  async addCounter(input) {
    return (await mutate("admin/counters", "POST", input)).json() as Promise<Counter>;
  },
  async grantOperator(input) {
    return (await mutate("admin/operators", "POST", input)).json() as Promise<OperatorGrant>;
  },
  async revokeOperator(id) {
    await mutate(`admin/operators/${encodeURIComponent(id)}`, "DELETE");
  },
};
