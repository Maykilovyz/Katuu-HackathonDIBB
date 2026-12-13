import type { Metadata } from "next";
import { InicioPescador } from "./InicioPescador";

export const metadata: Metadata = { title: "Área do pescador" };

export default function PaginaPescador() {
  return <InicioPescador />;
}
