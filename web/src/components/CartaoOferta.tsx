import Link from "next/link";
import { FotoOferta } from "./FotoOferta";
import { Contador } from "./Contador";
import { Icone } from "./Icone";
import { formatarDistancia, formatarReais, porUnidade, precoAtual, precoBaixou } from "@/lib/preco";
import type { Oferta, OfertaProxima } from "@/lib/tipos";

type DadosCartao = Oferta & Partial<Pick<OfertaProxima, "preco_atual" | "produtor_nome" | "produtor_comunidade">>;

/**
 * Cartão da vitrine. Responde, nesta ordem, o que a pessoa quer saber:
 * o que é → quanto custa (e quanto já baixou, no formato "de … por …" das lojas)
 * → de quem e quão longe → até quando. A seta à direita mostra que dá para tocar.
 */
export function CartaoOferta({ oferta, agora, distanciaKm }: { oferta: DadosCartao; agora: number | null; distanciaKm?: number }) {
  const preco = agora ? precoAtual(oferta, agora) : Number(oferta.preco_atual ?? oferta.preco_inicial);
  const baixou = precoBaixou(oferta.preco_inicial, preco);
  const deQuem = [oferta.produtor_nome, oferta.produtor_comunidade].filter(Boolean).join(" · ");

  return (
    <Link href={`/oferta/${oferta.id}`} className="cartao flex items-center gap-3 p-3 transition-transform active:scale-[0.99]">
      <FotoOferta url={oferta.foto_url} categoria={oferta.categoria} alt={oferta.produto} className="size-24 shrink-0 self-start rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="truncate text-lg font-extrabold leading-tight">{oferta.produto}</h3>
        {baixou && (
          <p className="text-sm text-suave">
            de <s>{formatarReais(oferta.preco_inicial)}</s> por
          </p>
        )}
        <p className="font-titulo text-[1.45rem] font-extrabold leading-tight tabular-nums text-tinta">
          {formatarReais(preco)} <span className="font-sans text-base font-semibold text-suave">{porUnidade(oferta.unidade)}</span>
        </p>
        {deQuem && <p className="truncate text-sm text-suave">{deQuem}</p>}
        {/* Tempo e distância juntos: as duas coisas que decidem se dá para ir buscar */}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Contador expiraEm={oferta.expira_em} agora={agora} />
          {distanciaKm !== undefined && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-tinta">
              <Icone nome="local" tamanho={16} className="text-azul" />
              <span className="sr-only">Distância: </span>
              {formatarDistancia(distanciaKm)}
            </span>
          )}
        </div>
      </div>
      <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
    </Link>
  );
}
