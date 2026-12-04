import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Antree · Antrean Cabang",
  description: "Prototipe pengelolaan antrean Antree untuk satu cabang.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
