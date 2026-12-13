import { Suspense } from "react";
import { DetalheReserva } from "./DetalheReserva";

export default function PaginaReserva() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-96 animate-pulse" />}>
      <DetalheReserva />
    </Suspense>
  );
}
