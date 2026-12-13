import { Suspense } from "react";
import type { Metadata } from "next";
import { DetalhePedido } from "./DetalhePedido";

export const metadata: Metadata = { title: "Seu pedido" };

export default function PaginaPedido() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-96 animate-pulse" />}>
      <DetalhePedido />
    </Suspense>
  );
}
