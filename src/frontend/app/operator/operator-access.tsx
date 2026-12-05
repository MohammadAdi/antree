"use client";

import { StaffScreen } from "../../features/staff-access/presentation/staff-screen";
import { httpStaffAccess } from "../../features/staff-access/infrastructure/http-staff-access";
import { createStaffCounter } from "../../features/queue/infrastructure/staff-counter";
import { StaffOperatorConsole } from "../../features/queue/presentation/staff-operator-console";
import { QueueExperience } from "../queue-experience";

export function OperatorAccess({ api }: { api: boolean }) {
  if (!api) return <QueueExperience view="operator" />;
  return <StaffScreen audience="operator" demo={false} access={httpStaffAccess}
    operatorContent={() => <StaffOperatorConsole create={createStaffCounter} />} />;
}
