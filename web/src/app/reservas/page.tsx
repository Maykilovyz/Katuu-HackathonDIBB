import type { Metadata } from "next";
import { MinhasReservas } from "./MinhasReservas";

export const metadata: Metadata = { title: "Meus pedidos" };

export default function PaginaReservas() {
  return (
    <main className="px-4">
      <MinhasReservas />
    </main>
  );
}
