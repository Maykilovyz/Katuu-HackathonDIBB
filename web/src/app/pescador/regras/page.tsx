import type { Metadata } from "next";
import { RegrasPescador } from "./RegrasPescador";

export const metadata: Metadata = { title: "Adepará e legislação" };

export default function PaginaRegrasPescador() {
  return <RegrasPescador />;
}
