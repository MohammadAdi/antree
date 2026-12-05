import { StaffAccessError, type StaffAccess } from "../application/staff-access";
import type { StaffSession } from "../domain/staff-session";

function request(action: string, init?: RequestInit) {
  return fetch(`/api/staff/${action}`, {
    ...init, credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(8000),
  });
}

async function mutate(action: "sign-in" | "sign-out", input?: object) {
  const csrf = await request("antiforgery");
  if (!csrf.ok) throw new StaffAccessError(csrf.status);
  const { requestToken } = await csrf.json() as { requestToken: string };
  const headers = new Headers({ "X-CSRF-TOKEN": requestToken });
  if (input !== undefined) headers.set("Content-Type", "application/json");
  return request(action, {
    method: "POST", headers, body: input === undefined ? undefined : JSON.stringify(input),
  });
}

export const httpStaffAccess: StaffAccess = {
  async readSession() {
    const response = await request("me");
    if (response.status === 401) return null;
    if (!response.ok) throw new StaffAccessError(response.status);
    return response.json() as Promise<StaffSession>;
  },
  async signIn(credentials) {
    const response = await mutate("sign-in", credentials);
    if (!response.ok) throw new StaffAccessError(response.status);
    return response.json() as Promise<StaffSession>;
  },
  async signOut() {
    const response = await mutate("sign-out");
    if (!response.ok && response.status !== 401) throw new StaffAccessError(response.status);
  },
};
