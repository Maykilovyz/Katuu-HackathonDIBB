import type { Metadata } from "next";
import { NovaOferta } from "./NovaOferta";

export const metadata: Metadata = { title: "Publicar excedente" };

export default function PaginaNovaOferta() {
  return (
    <main className="px-4 pt-4">
      <NovaOferta />
    </main>
  );
}
