/**
 * Catálogo de espécies e tipos do reconhecimento de peixe via Gemini.
 * Módulo puro (sem React nem Supabase).
 *
 * Os preços de referência de exemplo vêm exclusivamente dos dados de
 * demonstração já presentes no site (supabase/seed.sql). Nenhuma espécie
 * fora desse catálogo recebe preço inventado.
 */

export type Confianca = "alta" | "media" | "baixa";

export interface InfoEspecieReferencia {
  chave: EspecieChave;
  rotulo: string;
  /** Preço de referência de exemplo (R$/kg) vindo do seed do site, ou null se não cadastrado. */
  precoReferenciaKg: number | null;
  /** Origem/contexto do preço de referência de exemplo. */
  detalheReferencia: string;
}

export const ESPECIES_VALIDAS = [
  "pescada amarela",
  "tambaqui",
  "dourada",
  "pratiqueira",
  "piramutaba",
  "filhote",
  "pescada gó",
  "tucunaré",
  "pirarucu",
  "mapará",
  "curimatã",
  "gurijuba",
  "outra",
] as const;

export type EspecieChave = (typeof ESPECIES_VALIDAS)[number];

/**
 * Tabela de espécies reconhecíveis e preços de referência de exemplo
 * extraídos de supabase/seed.sql (agendamentos e Fecha o Dia).
 */
export const CATALOGO_ESPECIES: Record<EspecieChave, InfoEspecieReferencia> = {
  "pescada amarela": {
    chave: "pescada amarela",
    rotulo: "Pescada amarela",
    precoReferenciaKg: 13.0,
    detalheReferencia: "Referência de exemplo (agendamento demo · inteiro; Fecha o Dia R$ 18,00/kg)",
  },
  tambaqui: {
    chave: "tambaqui",
    rotulo: "Tambaqui",
    precoReferenciaKg: 16.0,
    detalheReferencia: "Referência de exemplo (agendamento demo · inteiro; Fecha o Dia R$ 22,00/kg)",
  },
  dourada: {
    chave: "dourada",
    rotulo: "Dourada",
    precoReferenciaKg: 20.0,
    detalheReferencia: "Referência de exemplo (agendamento demo · inteiro; Fecha o Dia R$ 28,00/kg)",
  },
  pratiqueira: {
    chave: "pratiqueira",
    rotulo: "Pratiqueira",
    precoReferenciaKg: 12.0,
    detalheReferencia: "Referência de exemplo (Fecha o Dia demo · preço inicial)",
  },
  piramutaba: {
    chave: "piramutaba",
    rotulo: "Piramutaba",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  filhote: {
    chave: "filhote",
    rotulo: "Filhote",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  "pescada gó": {
    chave: "pescada gó",
    rotulo: "Pescada gó",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  "tucunaré": {
    chave: "tucunaré",
    rotulo: "Tucunaré",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  pirarucu: {
    chave: "pirarucu",
    rotulo: "Pirarucu",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  "mapará": {
    chave: "mapará",
    rotulo: "Mapará",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  "curimatã": {
    chave: "curimatã",
    rotulo: "Curimatã",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  gurijuba: {
    chave: "gurijuba",
    rotulo: "Gurijuba",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
  outra: {
    chave: "outra",
    rotulo: "Outra espécie",
    precoReferenciaKg: null,
    detalheReferencia: "Sem preço de referência de exemplo cadastrado no site",
  },
};

export const ESPECIES_COM_REFERENCIA: InfoEspecieReferencia[] = ESPECIES_VALIDAS.map(
  (chave) => CATALOGO_ESPECIES[chave],
).filter((item) => item.precoReferenciaKg !== null);

export interface ResultadoReconhecimento {
  eh_peixe: boolean;
  especie: EspecieChave;
  nome_cientifico: string;
  confianca: Confianca;
  alternativas: EspecieChave[];
  motivo: string;
}

export interface ErroReconhecimento {
  titulo: string;
  mensagem: string;
}

export type RespostaReconhecimento =
  | { ok: true; resultado: ResultadoReconhecimento }
  | { ok: false; erro: ErroReconhecimento };

export function normalizarEspecie(especieBruta: unknown): EspecieChave {
  if (typeof especieBruta !== "string") return "outra";
  const limpo = especieBruta.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(CATALOGO_ESPECIES, limpo)) {
    return limpo as EspecieChave;
  }
  return "outra";
}

export function obterInfoEspecie(chave: EspecieChave): InfoEspecieReferencia {
  return CATALOGO_ESPECIES[chave] ?? CATALOGO_ESPECIES.outra;
}
