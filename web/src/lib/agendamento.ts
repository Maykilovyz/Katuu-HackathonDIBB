/**
 * Contas e textos do peixe agendado (funções puras, sem React).
 * As contas de dinheiro seguem o mesmo arredondamento das funções SQL
 * reservar_agendado() e demo_conferir_lote(): round(x, 2) do Postgres,
 * meio para cima, feito em centavos para não errar por ponto flutuante.
 */
import { formatarQtd } from "./preco";
import type { Agendamento, Especie, ReservaAgendada } from "./tipos";

/** Comissão Katuu: 10% paga por quem compra, por cima do preço do pescador. */
export const TAXA_KATUU = 0.1;

const FUSO_BELEM = "America/Belem";

/** Valor com até 2 casas → inteiro em centavos, como o round(x, 2) do Postgres. */
function centavos(valor: number): number {
  return Math.round(Number((Number(valor) * 100).toPrecision(12)));
}

/** Centavos × percentual (até 3 casas, como taxa_pct numeric(4,3)), arredondado. */
function aplicarPct(valorCentavos: number, pct: number): number {
  return Math.round((valorCentavos * Math.round(pct * 1000)) / 1000);
}

/**
 * Valores ESTIMADOS de uma reserva (antes da conferência do lote):
 * produto = round(kg × preço/kg, 2) → vai para o pescador;
 * taxa = round(produto × 10%, 2) → Katuu; entrega = taxa da rota (0 se retirada).
 * Mesma conta do total_estimado em reservar_agendado().
 */
export function valoresEstimados({
  quantidadeKg,
  precoKg,
  taxaEntrega = 0,
}: {
  quantidadeKg: number;
  precoKg: number;
  taxaEntrega?: number;
}): { produto: number; taxa: number; entrega: number; total: number } {
  const produto = Math.round((centavos(quantidadeKg) * centavos(precoKg)) / 100);
  const taxa = aplicarPct(produto, TAXA_KATUU);
  const entrega = centavos(taxaEntrega);
  return {
    produto: produto / 100,
    taxa: taxa / 100,
    entrega: entrega / 100,
    total: (produto + taxa + entrega) / 100,
  };
}

/**
 * Como o Pix (já com o peso real conferido) se divide:
 * pescador recebe o produto, a Katuu a taxa, o entregador a taxa de entrega.
 * Antes da conferência valor_produto/valor_taxa são null e contam como 0.
 */
export function divisaoPix({
  valor_produto,
  valor_taxa,
  taxa_entrega,
}: Pick<ReservaAgendada, "valor_produto" | "valor_taxa" | "taxa_entrega">): {
  pescador: number;
  katuu: number;
  entregador: number;
} {
  return {
    pescador: Number(valor_produto ?? 0),
    katuu: Number(valor_taxa ?? 0),
    entregador: Number(taxa_entrega ?? 0),
  };
}

/** Quilos que ainda dá para reservar (previsto − reservado, nunca negativo). */
export function disponivelKg(
  agendamento: Pick<Agendamento, "quantidade_prevista_kg" | "quantidade_reservada_kg">,
): number {
  const resto = centavos(agendamento.quantidade_prevista_kg) - centavos(agendamento.quantidade_reservada_kg);
  return Math.max(0, resto) / 100;
}

/** "06:00:00" → "6h"; "06:30:00" → "6h30". */
function hora(valor: string): string {
  const [h = "0", m = "0"] = valor.split(":");
  const min = Number(m);
  return `${Number(h)}h${min ? String(min).padStart(2, "0") : ""}`;
}

/** Janela de coleta: formatarJanela("06:00:00", "09:00:00") → "6h às 9h". */
export function formatarJanela(inicio: string, fim: string): string {
  return `${hora(inicio)} às ${hora(fim)}`;
}

/** "AAAA-MM-DD" de hoje no fuso de Belém. */
function hojeEmBelem(agora: Date): string {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_BELEM,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** "AAAA-MM-DD" → meio-dia UTC desse dia (evita virar o dia por causa do fuso). */
function diaUtc(dia: string): Date {
  const [a, m, d] = dia.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d, 12));
}

const semana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });
const diaMes = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });

/**
 * Rótulo do dia da coleta, sempre pelo relógio de Belém:
 * "hoje", "amanhã" ou "sex., 18/12".
 */
export function rotuloDia(diaColeta: string, agora: Date): string {
  const dia = diaUtc(diaColeta);
  const diferenca = Math.round((dia.getTime() - diaUtc(hojeEmBelem(agora)).getTime()) / 86_400_000);
  if (diferenca === 0) return "hoje";
  if (diferenca === 1) return "amanhã";
  return `${semana.format(dia)}, ${diaMes.format(dia)}`;
}

/** Peso típico de um peixe inteiro: "2 a 3 kg", "1,5 a 3 kg", "cerca de 2 kg" ou "" se não houver. */
export function pesoEstimadoTexto(especie: Pick<Especie, "peso_min_kg" | "peso_max_kg">): string {
  const min = especie.peso_min_kg == null ? null : Number(especie.peso_min_kg);
  const max = especie.peso_max_kg == null ? null : Number(especie.peso_max_kg);
  if (min != null && max != null) {
    return min === max ? `${formatarQtd(min)} kg` : `${formatarQtd(min)} a ${formatarQtd(max)} kg`;
  }
  const unico = min ?? max;
  return unico == null ? "" : `cerca de ${formatarQtd(unico)} kg`;
}
