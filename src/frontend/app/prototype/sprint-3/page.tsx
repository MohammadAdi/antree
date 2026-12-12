import type { Metadata } from "next";
import { OperatorPrototype } from "./operator-prototype";

export const metadata: Metadata = {
  title: "Operasional Loket · Antree",
  description: "Prototipe interaktif layar operator Antree Sprint 3.",
};

export default function SprintThreePrototype() {
  return <OperatorPrototype />;
}
