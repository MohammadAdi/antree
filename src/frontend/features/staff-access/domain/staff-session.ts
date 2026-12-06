export type BranchStaffSession = { id: string; tenantId: string; role: "branchAdmin" | "operator"; branchId: string; branchName: string };
export type OwnerSession = { id: string; tenantId: string; role: "owner"; branchId: null; branchName: null };
export type StaffSession = BranchStaffSession | OwnerSession;
