import type { FormaEntrega, StatusReservaAgendada } from "./tipos";

/** O que a função pública lote_publico() devolve (sem dados de quem comprou). */
export type LotePublico = {
  id: string;
  status: StatusReservaAgendada;
  entrega: FormaEntrega;
  quantidade_kg: number;
  peso_real_kg: number | null;
  criada_em: string;
  conferida_em: string | null;
  paga_em: string | null;
  dia_coleta: string;
  coleta_inicio: string;
  coleta_fim: string;
  origem: string | null;
  ponto_retirada: string;
  especie: { nome: string; foto_url: string | null; peso_min_kg: number | null; peso_max_kg: number | null; em_defeso: boolean };
  pescador: { id: string; nome: string; comunidade: string | null };
  rota: { nome: string; janela_entrega: string } | null;
};

/** Caminho da página do lote, dentro de Meus pedidos. */
export const caminhoLote = (id: string) => `/reservas/lote/${id}`;

/** Endereço completo que vai no QR (qualquer câmera de celular abre). */
export function enderecoLote(id: string): string {
  const base = typeof window === "undefined" ? "https://cirfra.vercel.app" : window.location.origin;
  return `${base}${caminhoLote(id)}`;
}
