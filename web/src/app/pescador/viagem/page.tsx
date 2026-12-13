import type { Metadata } from "next";
import { ViagemPescador } from "./ViagemPescador";

export const metadata: Metadata = { title: "Viagem de hoje" };

export default function PaginaViagemPescador() {
  return <ViagemPescador />;
}
