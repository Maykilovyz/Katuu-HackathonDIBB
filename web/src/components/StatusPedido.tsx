import { formatarJanela, rotuloDia } from "@/lib/agendamento";
import type { ReservaAgendadaComDetalhes, StatusReservaAgendada } from "@/lib/tipos";

// Status do peixe agendado em palavras do dia a dia, sem jargão
const ESTILO: Record<StatusReservaAgendada, { rotulo: string; classe: string }> = {
  reservada: { rotulo: "Aguardando conferência", classe: "bg-azul-claro text-azul" },
  conferida: { rotulo: "Falta pagar", classe: "bg-miriti-claro text-miriti-escuro" },
  paga: { rotulo: "Pago", classe: "bg-azul text-branco" },
  retirada: { rotulo: "Entregue", classe: "bg-marinho-claro text-marinho" },
  cancelada: { rotulo: "Cancelado", classe: "bg-borda text-suave" },
};

/**
 * Quando buscar ou receber, pelo dia e pela janela de verdade:
 * "Busque amanhã, 6h às 9h" ou "Entrega amanhã, 8h às 11h".
 * Pago não quer dizer "pode buscar agora": a coleta pode ser só amanhã.
 */
export function quandoReceber(reserva: Pick<ReservaAgendadaComDetalhes, "entrega" | "agendamentos">, agora: number): string {
  const ag = reserva.agendamentos;
  const dia = rotuloDia(ag.dia_coleta, new Date(agora));
  if (reserva.entrega === "entrega") return ag.rotas ? `Entrega ${dia}, ${ag.rotas.janela_entrega}` : `Entrega ${dia}`;
  return `Busque ${dia}, ${formatarJanela(ag.coleta_inicio, ag.coleta_fim)}`;
}

/** Selo curto; depois de pagar, a frase de quando buscar/receber vem logo abaixo. */
export function StatusPedido({ status, quando }: { status: StatusReservaAgendada; quando?: string }) {
  const e = ESTILO[status];
  return (
    <>
      <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-sm font-bold ${e.classe}`}>{e.rotulo}</span>
      {status === "paga" && quando && <span className="mt-1 block text-base font-semibold text-tinta">{quando}</span>}
    </>
  );
}
