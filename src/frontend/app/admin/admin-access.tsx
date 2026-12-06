"use client";

import { useMemo } from "react";
import { createDemoBranchAdmin } from "../../features/branch-admin/infrastructure/demo-branch-admin";
import { httpBranchAdmin } from "../../features/branch-admin/infrastructure/http-branch-admin";
import { AdminWorkspace } from "../../features/branch-admin/presentation/admin-workspace";
import { OwnerWorkspace } from "../../features/company-profile/presentation/owner-workspace";
import type { BranchStaffSession } from "../../features/staff-access/domain/staff-session";
import { demoStaffAccess } from "../../features/staff-access/infrastructure/demo-staff-access";
import { httpStaffAccess } from "../../features/staff-access/infrastructure/http-staff-access";
import { StaffScreen } from "../../features/staff-access/presentation/staff-screen";

function Workspace({ demo, session, onSessionExpired }: {
  demo: boolean;
  session: BranchStaffSession;
  onSessionExpired: () => void;
}) {
  const scope = `${session.tenantId}:${session.branchId}`;
  const admin = useMemo(() => demo ? createDemoBranchAdmin(scope) : httpBranchAdmin, [demo, scope]);
  return <AdminWorkspace demo={demo} session={session} admin={admin} onSessionExpired={onSessionExpired} />;
}

export function AdminAccess({ mode }: { mode: "demo" | "api" }) {
  const demo = mode === "demo";
  return <StaffScreen demo={demo} access={demo ? demoStaffAccess : httpStaffAccess}
    ownerContent={(session, onSessionExpired, signOut) => (
      <OwnerWorkspace key={session.id} onSessionExpired={onSessionExpired} signOut={signOut} />
    )}
    adminContent={(session, onSessionExpired) => (
      <Workspace key={`${session.tenantId}:${session.branchId}:${session.id}`}
        demo={demo} session={session} onSessionExpired={onSessionExpired} />
    )} />;
}
