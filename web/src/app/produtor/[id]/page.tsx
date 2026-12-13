import { Suspense } from "react";
import { PerfilProdutor } from "./PerfilProdutor";

export default function PaginaPerfilProdutor() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-72 animate-pulse" />}>
      <PerfilProdutor />
    </Suspense>
  );
}
