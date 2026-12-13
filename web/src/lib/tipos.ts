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
