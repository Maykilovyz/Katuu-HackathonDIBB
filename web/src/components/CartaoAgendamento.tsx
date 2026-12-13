import Link from "next/link";
import { FotoOferta } from "./FotoOferta";
import { Icone } from "./Icone";
import { precoKgComprador } from "./agendados";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { disponivelKg, formatarJanela, rotuloDia } from "@/lib/agendamento";
import type { AgendamentoComDetalhes } from "@/lib/tipos";

/**
 * Cartão do peixe agendado. Responde, nesta ordem: que peixe → quando chega
 * → quanto a pessoa paga por kg (já com a taxa) → de onde e de quem → quanto resta.
 * O cartão inteiro é o link para reservar.
 */
export function CartaoAgendamento({ agendamento: a, agora }: { agendamento: AgendamentoComDetalhes; agora: number }) {
  const restam = disponivelKg(a);
  const quando = `${rotuloDia(a.dia_coleta, new Date(agora))}, ${formatarJanela(a.coleta_inicio, a.coleta_fim)}`;
  const deOnde = [a.origem, a.produtores?.nome].filter(Boolean).join(" · ");

  return (
    <Link href={`/agendar/${a.id}`} className="cartao block p-3 transition-transform active:scale-[0.99]">
      <div className="flex items-center gap-3">
        <FotoOferta url={a.especies.foto_url} categoria="peixe" alt={a.especies.nome} className="size-24 shrink-0 self-start rounded-2xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-lg font-extrabold leading-tight">{a.especies.nome}</h3>
          <p className="flex items-center gap-1 text-sm font-semibold text-tinta">
            <Icone nome="relogio" tamanho={16} className="shrink-0 text-azul" />
            {quando}
          </p>
          <p className="mt-1 font-titulo text-[1.45rem] font-extrabold leading-tight tabular-nums text-tinta">{formatarReais(precoKgComprador(a.preco_kg))}</p>
          <p className="text-sm text-suave">por kg, já com a taxa</p>
          {deOnde && <p className="truncate text-sm text-suave">{deOnde}</p>}
        </div>
        <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-bold ${restam > 0 ? "bg-fundo text-tinta" : "bg-borda text-suave"}`}>
          {restam > 0 ? `Restam ${formatarQtd(restam)} kg` : "Tudo reservado"}
        </span>
        {a.aceita_entrega && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-turquesa-claro px-2.5 py-1 text-sm font-bold text-turquesa-forte">
            <Icone nome="casa" tamanho={15} espessura={2.2} />
            Entrega na {a.rotas?.nome ?? "Rota Centro"}
          </span>
        )}
      </div>
    </Link>
  );
}
