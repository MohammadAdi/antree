export type StaffSession = {
  id: string;
  role: "branchAdmin" | "operator";
  tenantId: string;
  branchId: string;
  branchName: string;
};
