import { Suspense } from "react";
import type { Metadata } from "next";
import { DetalhePedidoPescador } from "./DetalhePedidoPescador";

export const metadata: Metadata = { title: "Detalhe do pedido" };

export default function PaginaDetalhePedidoPescador() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-96 animate-pulse" />}>
      <DetalhePedidoPescador />
    </Suspense>
  );
}
