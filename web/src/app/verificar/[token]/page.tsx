import { Suspense } from "react";
import type { Metadata } from "next";
import { VerificarEntrega } from "./VerificarEntrega";

export const metadata: Metadata = { title: "Verificar entrega" };

export default function PaginaVerificarEntrega() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-96 animate-pulse" />}>
      <VerificarEntrega />
    </Suspense>
  );
}
