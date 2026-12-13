import { Suspense } from "react";
import { DetalheOferta } from "./DetalheOferta";

export default function PaginaOferta() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-72 animate-pulse" />}>
      <DetalheOferta />
    </Suspense>
  );
}
