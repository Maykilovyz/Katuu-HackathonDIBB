import type { Metadata } from "next";
import { PainelProdutor } from "./PainelProdutor";

export const metadata: Metadata = { title: "Área do produtor" };

export default function PaginaProdutor() {
  return (
    <main className="px-4">
      <PainelProdutor />
    </main>
  );
}
