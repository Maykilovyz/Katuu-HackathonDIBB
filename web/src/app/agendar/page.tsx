import { Suspense } from "react";
import type { Metadata } from "next";
import { Topo } from "@/components/Topo";
import { ListaAgendar } from "./ListaAgendar";

export const metadata: Metadata = { title: "Peixe para reservar" };

export default function PaginaAgendar() {
  return (
    <main className="px-4">
      <Topo />
      <span aria-hidden className="traco-katuu mt-1" />
      <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight">Peixe para reservar</h1>
      <p className="mt-1 text-base text-suave">Peixe inteiro, no gelo. Você só paga depois da conferência.</p>

      {/* useSearchParams (filtro ?especie=) precisa de Suspense nesta versão do Next */}
      <Suspense
        fallback={
          <div aria-busy className="mt-4 flex flex-col gap-3">
            <div className="cartao h-12 animate-pulse rounded-full" />
            <div className="cartao h-40 animate-pulse" />
            <div className="cartao h-40 animate-pulse" />
          </div>
        }
      >
        <ListaAgendar />
      </Suspense>
    </main>
  );
}
