import { Suspense } from "react";
import type { Metadata } from "next";
import { DetalheLote } from "./DetalheLote";

export const metadata: Metadata = { title: "Detalhes do peixe" };

export default function PaginaLote() {
  return (
    <Suspense fallback={<div className="cartao m-4 h-96 animate-pulse" />}>
      <DetalheLote />
    </Suspense>
  );
}
