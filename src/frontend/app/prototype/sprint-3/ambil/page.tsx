import type { Metadata } from "next";
import { CustomerPrototype } from "../public-prototype";

export const metadata: Metadata = { title: "Ambil Antrean Demo · Antree" };

export default async function SprintThreeCustomerPage({ searchParams }: {
  searchParams: Promise<{ tiket?: string | string[] }>;
}) {
  const { tiket } = await searchParams;
  const ticketNumber = typeof tiket === "string" ? tiket : undefined;
  return <CustomerPrototype ticketNumber={ticketNumber} />;
}
