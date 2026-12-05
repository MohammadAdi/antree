import type { StaffAccess } from "../application/staff-access";
import type { StaffSession } from "../domain/staff-session";

const sessionKey = "antree:demo:staff";
const session: StaffSession = {
  id: "demo-admin",
  role: "branchAdmin",
  tenantId: "demo",
  branchId: "demo-menteng",
  branchName: "Cabang Menteng",
};

export const demoStaffAccess: StaffAccess = {
  async readSession() {
    return sessionStorage.getItem(sessionKey) === "signed-in" ? session : null;
  },
  async signIn() {
    sessionStorage.setItem(sessionKey, "signed-in");
    return session;
  },
  async signOut() {
    sessionStorage.removeItem(sessionKey);
  },
};
