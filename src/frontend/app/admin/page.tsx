import type { Metadata } from "next";
import { AdminAccess } from "./admin-access";

export const metadata: Metadata = { title: "Admin Cabang · Antree" };

export default function AdminPage() {
  return <AdminAccess mode={process.env.ANTREE_STAFF_API_ORIGIN ? "api" : "demo"} />;
}
