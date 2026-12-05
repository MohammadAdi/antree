"use client";

import { demoStaffAccess } from "../../features/staff-access/infrastructure/demo-staff-access";
import { httpStaffAccess } from "../../features/staff-access/infrastructure/http-staff-access";
import { StaffScreen } from "../../features/staff-access/presentation/staff-screen";

export function AdminAccess({ mode }: { mode: "demo" | "api" }) {
  return <StaffScreen demo={mode === "demo"} access={mode === "demo" ? demoStaffAccess : httpStaffAccess} />;
}
