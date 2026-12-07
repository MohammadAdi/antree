import type { Metadata } from "next";
import { AdminPrototype } from "../admin-prototype";

export const metadata: Metadata = {
  title: "Dashboard Admin Cabang · Antree",
  description: "Prototipe dashboard dan pengaturan Admin Cabang Antree Sprint 3.",
};

export default function SprintThreeBranchAdminDemo() {
  return <AdminPrototype />;
}
