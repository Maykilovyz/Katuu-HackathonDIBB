import { Suspense } from "react";
import type { Metadata } from "next";
import { DetalheAgendamento } from "./DetalheAgendamento";

export const metadata: Metadata = { title: "Reservar peixe" };

export default function PaginaAgendamento() {
  // useParams com id desconhecido no build: o Suspense dá o esqueleto da tela
  return (
    <Suspense fallback={<div className="cartao m-4 h-72 animate-pulse" />}>
      <DetalheAgendamento />
    </Suspense>
  );
}
