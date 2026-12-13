import Link from "next/link";
import { Topo, Chip } from "@/components/Topo";
import { Icone } from "@/components/Icone";
import { VitrineAgendados } from "@/components/VitrineAgendados";
import { FeedOfertas } from "./FeedOfertas";

export default function Inicio() {
  return (
    <main className="px-4">
      <Topo
        direita={
          <Link href="/reconhecer" className="inline-flex min-h-11 items-center">
            <Chip>
              <Icone nome="camera" tamanho={16} />
              Reconhecer peixe
            </Chip>
          </Link>
        }
      />

      <span aria-hidden className="traco-katuu mt-1" />
      <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight">
        Reserve o peixe <span className="text-azul">de amanhã.</span>
      </h1>
      <p className="mt-1 text-base text-suave">Direto do pescador do Ver-o-Peso. Você só paga depois da conferência.</p>

      <Link
        href="/reconhecer"
        className="cartao mt-4 flex items-center justify-between gap-3 p-4 transition-colors hover:bg-azul-claro/40"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-azul-claro text-azul">
            <Icone nome="camera" tamanho={22} />
          </span>
          <span>
            <strong className="block text-base font-extrabold text-tinta">Reconhecer peixe pela foto</strong>
            <span className="block text-sm text-suave">Identifique a espécie na hora com a câmera</span>
          </span>
        </span>
        <Icone nome="seta" tamanho={20} className="shrink-0 text-marinho" />
      </Link>

      {/* Venda principal: peixe agendado */}
      <VitrineAgendados />

      {/* Complemento: o que sobrou hoje, com preço caindo */}
      <FeedOfertas />
    </main>
  );
}
