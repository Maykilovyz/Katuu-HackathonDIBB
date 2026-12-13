import type { Metadata } from "next";
import Link from "next/link";
import { PainelProdutor } from "./PainelProdutor";

export const metadata: Metadata = { title: "Área do produtor" };

export default function PaginaProdutor() {
  return (
    <main className="px-4">
      <PainelProdutor />
      <div className="mt-6 pb-2 text-center">
        <Link
          href="/pescador"
          className="inline-flex min-h-11 items-center justify-center px-4 text-sm font-semibold text-suave underline underline-offset-4 hover:text-marinho"
        >
          Sou pescador
        </Link>
      </div>
    </main>
  );
}
