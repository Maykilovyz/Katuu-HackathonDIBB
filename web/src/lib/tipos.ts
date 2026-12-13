export type Categoria = "peixe" | "camarao" | "acai" | "frutas" | "verduras" | "farinha" | "outros";
export type TipoProdutor = "pescador" | "agricultor" | "ribeirinho" | "extrativista";
export type StatusReserva = "pendente" | "paga" | "retirada" | "cancelada";
export type FormaEntrega = "retirada" | "entrega";

export interface Produtor {
  id: string;
  user_id: string | null;
  nome: string;
  telefone: string | null;
  tipo: TipoProdutor;
  comunidade: string | null;
  descricao: string | null;
  foto_url: string | null;
  lat: number;
  lng: number;
  criado_em: string;
  nota_media?: number;
  total_avaliacoes?: number;
}

export interface Oferta {
  id: string;
  produtor_id: string;
  produto: string;
  categoria: Categoria;
  foto_url: string | null;
  unidade: string;
  quantidade: number;
  quantidade_disponivel: number;
  preco_inicial: number;
  preco_minimo: number;
  origem: string | null;
  colhido_em: string | null;
  ponto_retirada: string | null;
  aceita_entrega: boolean;
  criada_em: string;
  expira_em: string;
}

/** Linha retornada pela função ofertas_proximas() */
export interface OfertaProxima extends Oferta {
  preco_atual: number;
  produtor_nome: string;
  produtor_tipo: TipoProdutor;
  produtor_comunidade: string | null;
  produtor_foto_url: string | null;
  produtor_nota: number;
  produtor_avaliacoes: number;
  lat: number;
  lng: number;
  distancia_km: number;
}

export interface Reserva {
  id: string;
  oferta_id: string;
  cliente_id: string;
  cliente_nome: string;
  cliente_telefone: string | null;
  quantidade: number;
  preco_unitario: number;
  total: number;
  entrega: FormaEntrega;
  endereco_entrega: string | null;
  status: StatusReserva;
  codigo_retirada: string;
  criada_em: string;
  paga_em: string | null;
}

export interface ReservaComOferta extends Reserva {
  ofertas: Oferta & { produtores: Pick<Produtor, "id" | "nome" | "telefone" | "comunidade"> };
}

// ---------------------------------------------------------------------
// Peixe agendado (migração 20261214000000_peixe_agendado.sql)
// ---------------------------------------------------------------------

export type StatusAgendamento = "aberto" | "fechado" | "cancelado";
export type StatusReservaAgendada = "reservada" | "conferida" | "paga" | "retirada" | "cancelada";

export interface Especie {
  id: string;
  nome: string;
  /** Peso típico de UM peixe inteiro (estimado). */
  peso_min_kg: number | null;
  peso_max_kg: number | null;
  em_defeso: boolean;
  observacao: string | null;
  ordem: number;
  /** Foto de catálogo (ilustrativa), ex.: "/peixes/tambaqui.jpg". */
  foto_url: string | null;
}

export interface Rota {
  id: string;
  nome: string;
  bairros: string[];
  /** Texto pronto para mostrar, ex: "8h às 11h". */
  janela_entrega: string;
  taxa_entrega: number;
  ativa: boolean;
}

export interface Agendamento {
  id: string;
  produtor_id: string;
  especie_id: string;
  /** "AAAA-MM-DD" (dia em Belém). */
  dia_coleta: string;
  /** "HH:MM:SS" */
  coleta_inicio: string;
  coleta_fim: string;
  quantidade_prevista_kg: number;
  quantidade_reservada_kg: number;
  /** Preço combinado com o pescador (o que ele recebe por kg). */
  preco_kg: number;
  origem: string | null;
  ponto_retirada: string;
  aceita_entrega: boolean;
  rota_id: string | null;
  status: StatusAgendamento;
  criado_em: string;
}

/** select('*, especies(*), produtores(id,nome,comunidade,telefone), rotas(*)') */
export interface AgendamentoComDetalhes extends Agendamento {
  especies: Especie;
  produtores: Pick<Produtor, "id" | "nome" | "comunidade" | "telefone">;
  rotas: Rota | null;
}

export interface ReservaAgendada {
  id: string;
  agendamento_id: string;
  cliente_id: string;
  cliente_nome: string;
  cliente_telefone: string;
  /** Peso estimado reservado. */
  quantidade_kg: number;
  /** Preço/kg travado na reserva. */
  preco_kg: number;
  /** Comissão Katuu paga por quem compra (0.1 = 10%). */
  taxa_pct: number;
  entrega: FormaEntrega;
  endereco_entrega: string | null;
  rota_id: string | null;
  taxa_entrega: number;
  total_estimado: number;
  /** Preenchidos na conferência do lote (null até lá). */
  peso_real_kg: number | null;
  valor_produto: number | null;
  valor_taxa: number | null;
  total: number | null;
  status: StatusReservaAgendada;
  codigo_retirada: string;
  qr_token?: string | null;
  criada_em: string;
  conferida_em: string | null;
  paga_em: string | null;
  retirada_em?: string | null;
}

/**
 * select('*, agendamentos(*, especies(*), produtores(id,nome,comunidade,telefone), rotas(*))')
 */
export interface ReservaAgendadaComDetalhes extends ReservaAgendada {
  agendamentos: AgendamentoComDetalhes;
}

// ---------------------------------------------------------------------
// Verificação de entrega por QR Code (migração 20261215000000)
// ---------------------------------------------------------------------

export type VerificacaoQr =
  | { encontrado: false }
  | {
      encontrado: true;
      status: StatusReservaAgendada;
      especie_nome: string;
      especie_foto_url: string | null;
      quantidade_kg: number;
      peso_real_kg: number | null;
      total_estimado: number;
      total: number | null;
      pescador_primeiro_nome: string;
      comunidade: string | null;
      entrega: FormaEntrega;
      ponto_retirada: string | null;
      rota_nome: string | null;
      janela_entrega: string | null;
      dia_coleta: string;
      coleta_inicio: string;
      coleta_fim: string;
      criada_em: string;
      conferida_em: string | null;
      paga_em: string | null;
      retirada_em: string | null;
      tentativas_restantes: number;
      bloqueado: boolean;
    };

export interface ResultadoConfirmacaoQr {
  ok: boolean;
  motivo: "confirmado" | "nao_encontrado" | "ja_entregue" | "nao_pago" | "bloqueado" | "codigo_incorreto";
  mensagem: string;
  tentativas_restantes?: number;
  retirada_em?: string | null;
  status?: StatusReservaAgendada;
}
