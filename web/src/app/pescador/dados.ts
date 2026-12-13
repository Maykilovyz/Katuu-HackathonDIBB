import { comTempoLimite, supabase } from "@/lib/supabase";
import type { FormaEntrega, StatusReservaAgendada, TipoProdutor } from "@/lib/tipos";

/** IDs fixos dos 5 pescadores e ribeirinhos de demonstração (supabase/seed.sql). */
export const DEMO_PESCADORES_IDS = [
  "11111111-0000-0000-0000-000000000001",
  "11111111-0000-0000-0000-000000000002",
  "11111111-0000-0000-0000-000000000003",
  "11111111-0000-0000-0000-000000000004",
  "11111111-0000-0000-0000-000000000005",
] as const;

export interface ProdutorDemo {
  id: string;
  nome: string;
  tipo: TipoProdutor;
  comunidade: string | null;
  descricao?: string | null;
}

export interface ReservaPescador {
  id: string;
  agendamento_id: string;
  cliente_nome: string;
  pedidos_do_comprador: number;
  especie_id: string;
  especie_nome: string;
  especie_foto_url: string | null;
  em_defeso: boolean;
  dia_coleta: string;
  coleta_inicio: string;
  coleta_fim: string;
  origem: string | null;
  ponto_retirada: string;
  quantidade_kg: number;
  peso_real_kg: number | null;
  preco_kg: number;
  valor_pescador: number;
  entrega: FormaEntrega;
  status: StatusReservaAgendada;
  criada_em: string;
  conferida_em: string | null;
  paga_em: string | null;
  confirmada_pescador_em: string | null;
  adiantamento_valor: number | null;
  adiantamento_em: string | null;
}

export interface EntradaDia {
  dia: string;
  total: number;
}

export interface ProximoAgendamento {
  id: string;
  especie_id: string;
  especie_nome: string;
  especie_foto_url: string | null;
  em_defeso: boolean;
  dia_coleta: string;
  coleta_inicio: string;
  coleta_fim: string;
  quantidade_prevista_kg: number;
  quantidade_reservada_kg: number;
  preco_kg: number;
  origem: string | null;
  ponto_retirada: string;
}

export interface PainelPescador {
  produtor: ProdutorDemo;
  hoje_belem: string;
  amanha_belem: string;
  pedidos_amanha: number;
  saldo_disponivel: number;
  saldo_a_receber: number;
  reservas: ReservaPescador[];
  entradas_30_dias: EntradaDia[];
  proximo_agendamento: ProximoAgendamento | null;
}

export interface EspecieRegra {
  id: string;
  nome: string;
  em_defeso: boolean;
  observacao: string | null;
}

export const ehDemoPescadorId = (id: string): boolean =>
  (DEMO_PESCADORES_IDS as readonly string[]).includes(id);

/** "06:00:00" → "6h"; "06:30:00" → "6h30". */
export function horaCurta(valor: string): string {
  const [h = "0", m = "0"] = valor.split(":");
  const min = Number(m);
  return `${Number(h)}h${min ? String(min).padStart(2, "0") : ""}`;
}

/** Horário estimado de saída (2h antes da coleta) para orientar a viagem sem prometer horário exato. */
export function saidaPrevista(coletaInicio: string): string {
  const [h = "6", m = "0"] = coletaInicio.split(":");
  const horaSaida = (Number(h) + 22) % 24;
  const min = Number(m);
  return `${horaSaida}h${min ? String(min).padStart(2, "0") : ""}`;
}

/** Nome curto do local para caber bem no título da viagem. */
export function localCurto(pontoRetirada: string): string {
  if (/ver-o-peso/i.test(pontoRetirada)) return "Ver-o-Peso";
  return pontoRetirada;
}

/** Peso em kg considerando o peso real quando o lote já foi conferido. */
export function kgEfetivo(reserva: Pick<ReservaPescador, "quantidade_kg" | "peso_real_kg">): number {
  return Number(reserva.peso_real_kg ?? reserva.quantidade_kg);
}

const diaSemanaFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long" });

/** "2026-12-14" → "segunda-feira". */
export function diaSemanaBelem(diaColeta: string): string {
  const [a, m, d] = diaColeta.slice(0, 10).split("-").map(Number);
  return diaSemanaFmt.format(new Date(Date.UTC(a, m - 1, d, 12)));
}

/** Calcula tempo restante até a coleta no fuso America/Belem (-03:00). */
export function tempoAteColeta(
  diaColeta: string,
  coletaInicio: string,
  coletaFim: string,
  agora: number,
): { principal: string; legenda: string; progresso: number } {
  const dia = diaColeta.slice(0, 10);
  const inicioMs = new Date(`${dia}T${coletaInicio.slice(0, 5)}:00-03:00`).getTime();
  const fimMs = new Date(`${dia}T${coletaFim.slice(0, 5)}:00-03:00`).getTime();
  if (Number.isNaN(inicioMs) || Number.isNaN(fimMs)) {
    return { principal: "--", legenda: "até a coleta", progresso: 0.25 };
  }
  const restanteMs = inicioMs - agora;
  if (restanteMs > 0) {
    const totalMin = Math.max(1, Math.floor(restanteMs / 60_000));
    const progresso = Math.min(0.95, Math.max(0.14, 1 - restanteMs / (24 * 3_600_000)));
    if (totalMin < 60) {
      return { principal: `${totalMin}min`, legenda: "até a coleta", progresso };
    }
    const totalHoras = Math.floor(totalMin / 60);
    const min = totalMin % 60;
    if (totalHoras < 24) {
      return {
        principal: `${totalHoras}h${min ? String(min).padStart(2, "0") : ""}`,
        legenda: "até a coleta",
        progresso,
      };
    }
    const dias = Math.floor(totalHoras / 24);
    const horas = totalHoras % 24;
    return {
      principal: horas ? `${dias}d ${horas}h` : `${dias}d`,
      legenda: "até a coleta",
      progresso,
    };
  }
  if (agora <= fimMs) {
    return { principal: "Agora", legenda: "janela aberta", progresso: 1 };
  }
  return { principal: "Encerrada", legenda: "coleta concluída", progresso: 1 };
}

/** Rótulo amigável do status da reserva na visão do pescador. */
export const STATUS_PESCADOR: Record<StatusReservaAgendada, { rotulo: string; classe: string }> = {
  reservada: { rotulo: "Aguardando coleta", classe: "bg-azul-claro text-azul" },
  conferida: { rotulo: "Conferido · falta pagar", classe: "bg-miriti-claro text-miriti-escuro" },
  paga: { rotulo: "Pago", classe: "bg-azul text-branco" },
  retirada: { rotulo: "Entregue", classe: "bg-marinho-claro text-marinho" },
  cancelada: { rotulo: "Cancelado", classe: "bg-borda text-suave" },
};

export async function listarPescadoresDemo(): Promise<ProdutorDemo[]> {
  const { data, error } = await comTempoLimite(
    supabase()
      .from("produtores")
      .select("id, nome, tipo, comunidade, descricao")
      .in("id", [...DEMO_PESCADORES_IDS])
      .order("id"),
  );
  if (error) throw error;
  return (data as ProdutorDemo[]) ?? [];
}

export async function carregarPainelPescador(produtorId: string): Promise<PainelPescador> {
  const { data, error } = await comTempoLimite(
    supabase().rpc("demo_painel_pescador", { p_produtor_id: produtorId }),
  );
  if (error) throw error;
  return data as PainelPescador;
}

export async function confirmarPedidoDemo(produtorId: string, reservaId: string): Promise<void> {
  const { error } = await comTempoLimite(
    supabase().rpc("demo_confirmar_pedido", { p_produtor_id: produtorId, p_reserva_id: reservaId }),
  );
  if (error) throw error;
}

export async function avisarLoteNaoSaiDemo(produtorId: string, reservaId: string): Promise<void> {
  const { error } = await comTempoLimite(
    supabase().rpc("demo_avisar_lote_nao_sai", { p_produtor_id: produtorId, p_reserva_id: reservaId }),
  );
  if (error) throw error;
}

export async function adiantarDemo(produtorId: string, reservaId: string, valor: number): Promise<void> {
  const { error } = await comTempoLimite(
    supabase().rpc("demo_adiantar", { p_produtor_id: produtorId, p_reserva_id: reservaId, p_valor: valor }),
  );
  if (error) throw error;
}
