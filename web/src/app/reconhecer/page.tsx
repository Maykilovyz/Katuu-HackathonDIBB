import type { Metadata } from "next";
import Link from "next/link";
import { Topo, Chip } from "@/components/Topo";
import { ReconhecerPeixe } from "@/components/ReconhecerPeixe";
import { Icone } from "@/components/Icone";
import { ESPECIES_COM_REFERENCIA } from "@/lib/reconhecimento";
import { formatarReais } from "@/lib/preco";

export const metadata: Metadata = {
  title: "Reconhecer peixe",
  description: "Fotografe um peixe regional do Pará para identificar a espécie e consultar preços de referência de exemplo.",
};

export default function PaginaReconhecer() {
  return (
    <main className="px-4">
      <Topo
        direita={
          <Link href="/pescador" className="min-h-11 inline-flex items-center">
            <Chip>
              <Icone nome="voltar" tamanho={16} />
              Voltar
            </Chip>
          </Link>
        }
      />

      <span aria-hidden className="traco-katuu mt-1" />
      <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight">
        Reconhecer <span className="text-azul">peixe pela foto</span>
      </h1>
      <p className="mt-1 text-base text-suave">
        Tire uma foto ou escolha da galeria para identificar espécies regionais de Belém e do Pará.
      </p>

      <div className="mt-5 flex flex-col gap-4">
        <ReconhecerPeixe
          mostrarReferencia
          titulo="1. Fotografe ou escolha o peixe"
          subtitulo="A foto é comprimida no aparelho antes da análise. Fotos que não forem de peixe são recusadas."
        />

        <section className="cartao p-5">
          <div className="flex items-center gap-2">
            <Icone nome="peixe" tamanho={20} className="text-azul" />
            <h2 className="text-lg font-extrabold">Espécies com referência de exemplo no site</h2>
          </div>
          <p className="mt-1 text-sm text-suave">
            Valores de demonstração já cadastrados no catálogo da Katuu (somente referência de exemplo).
          </p>
          <ul className="mt-3 divide-y divide-borda">
            {ESPECIES_COM_REFERENCIA.map((item) => (
              <li key={item.chave} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold text-tinta">{item.rotulo}</p>
                  <p className="text-xs text-suave">{item.detalheReferencia}</p>
                </div>
                <span className="shrink-0 font-extrabold text-turquesa-forte">
                  {item.precoReferenciaKg !== null ? `${formatarReais(item.precoReferenciaKg)}/kg` : "—"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
