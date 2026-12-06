import { StaffAccessError, type StaffAccess } from "../application/staff-access";
import type { StaffSession } from "../domain/staff-session";

export function staffRequest(action: string, init?: RequestInit) {
  return fetch(`/api/staff/${action}`, {
    ...init, credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(8000),
  });
}

export async function staffMutation(action: string, input?: object, method: "POST" | "PUT" = "POST") {
  const csrf = await staffRequest("antiforgery");
  if (!csrf.ok) throw new StaffAccessError(csrf.status);
  const { requestToken } = await csrf.json() as { requestToken: string };
  const headers = new Headers({ "X-CSRF-TOKEN": requestToken });
  if (input !== undefined) headers.set("Content-Type", "application/json");
  return staffRequest(action, {
    method, headers, body: input === undefined ? undefined : JSON.stringify(input),
  });
}

export const httpStaffAccess: StaffAccess = {
  async readSession() {
    const response = await staffRequest("me");
    if (response.status === 401) return null;
    if (!response.ok) throw new StaffAccessError(response.status);
    return response.json() as Promise<StaffSession>;
  },
  async signIn(credentials) {
    const response = await staffMutation("sign-in", credentials);
    if (!response.ok) throw new StaffAccessError(response.status);
    return response.json() as Promise<StaffSession>;
  },
  async signOut() {
    const response = await staffMutation("sign-out");
    if (!response.ok && response.status !== 401) throw new StaffAccessError(response.status);
  },
};
