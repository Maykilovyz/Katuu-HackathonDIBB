import type { Metadata } from "next";
import { ContaPescador } from "./ContaPescador";

export const metadata: Metadata = { title: "Conta do pescador" };

export default function PaginaContaPescador() {
  return <ContaPescador />;
}
