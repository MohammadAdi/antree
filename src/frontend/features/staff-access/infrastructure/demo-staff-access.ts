import type { StaffAccess } from "../application/staff-access";
import type { BranchStaffSession } from "../domain/staff-session";

const sessionKey = "antree:demo:staff";
export const demoStaffSession: BranchStaffSession = {
  id: "demo-admin",
  role: "branchAdmin",
  tenantId: "demo",
  branchId: "demo-menteng",
  branchName: "Cabang Menteng",
};

export const demoStaffAccess: StaffAccess = {
  async readSession() {
    return sessionStorage.getItem(sessionKey) === "signed-in" ? demoStaffSession : null;
  },
  async signIn() {
    sessionStorage.setItem(sessionKey, "signed-in");
    return demoStaffSession;
  },
  async signOut() {
    sessionStorage.removeItem(sessionKey);
  },
};
