import Link from "next/link";
import { Topo } from "@/components/Topo";
import { Icone } from "@/components/Icone";
import { VitrineAgendados } from "@/components/VitrineAgendados";
import { FeedOfertas } from "./FeedOfertas";
import { EscolhaPerfil } from "@/components/EscolhaPerfil";

export default function Inicio() {
  return (
    <>
      {/* Primeira tela: comprar ou pescador (some depois da escolha) */}
      <EscolhaPerfil />
      <main className="conteudo-inicio px-4">
        <Topo
          direita={
            <Link
              href="/reconhecer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marinho px-4 text-base font-bold text-branco shadow-cartao ring-2 ring-folha hover:bg-tinta"
            >
              <Icone nome="camera" tamanho={20} />
              Reconhecer peixe
            </Link>
          }
        />

        <span aria-hidden className="traco-katuu mt-1" />
        <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight">
          Reserve o peixe <span className="text-azul">de amanhã.</span>
        </h1>
        <p className="mt-1 text-base text-suave">Direto do pescador do Ver-o-Peso. Você só paga depois da conferência.</p>

        {/* Venda principal: peixe agendado */}
        <VitrineAgendados />

        {/* Complemento: o que sobrou hoje, com preço caindo */}
        <FeedOfertas />
      </main>
    </>
  );
}
