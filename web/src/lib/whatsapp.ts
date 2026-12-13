import type { Categoria } from "./tipos";

/**
 * Entende mensagens curtas do pescador, do jeito que se escreve no zap:
 *   "tambaqui 10kg 15 reais até 18h"
 *   "pescada 10 kg 18 2h"
 *   "dourada 3 cambadas r$ 40 ate 17:30"
 * Formato: <peixe> <quantidade+unidade> <preço> [até HH[:MM] | N horas]
 * A Katuu vende só peixe inteiro, in natura, no gelo: camarão, caranguejo,
 * açaí, farinha, verdura, fruta, posta e filé recebem uma resposta educada.
 */
export interface OfertaInterpretada {
  produto: string;
  categoria: Categoria;
  quantidade: number;
  unidade: string;
  preco: number;
  expiraEm: Date;
}

const UNIDADES: [RegExp, string][] = [
  [/^(kg|kgs|quilos?|kilos?)$/, "kg"],
  [/^(l|lt|litros?)$/, "litro"],
  [/^(un|und|unid|unidades?)$/, "unidade"],
  [/^(ma[cç]os?)$/, "maço"],
  [/^(cambadas?)$/, "cambada"],
  [/^(sacas?|sacos?)$/, "saca"],
  [/^(paneiros?)$/, "paneiro"],
];

const PALAVRAS_CATEGORIA: [RegExp, Categoria][] = [
  [/camar[aã]o/, "camarao"],
  [/a[cç]a[ií]/, "acai"],
  [/farinha|tapioca|goma/, "farinha"],
  [
    /tambaqui|pescad|filhote|dourada|tucunar[eé]|pirarucu|tainha|mapar[aá]|curimat[aã]|sardinha|jaraqui|pacu|aracu|acar[aá]|piramutaba|gurijuba|bagre|uritinga|pratiqueira|corvina|robalo|camurim|pirapitinga|tamuat[aá]|tra[ií]ra|til[aá]pia|surubim|peixe/,
    "peixe",
  ],
  [/tomate|alface|cheiro|jambu|couve|chic[oó]ria|maxixe|quiabo|cebolinha|coentro|verdura|pimenta|macaxeira|mandioca|ab[oó]bora/, "verduras"],
  [/banana|cupua[cç]u|bacuri|manga|abacaxi|laranja|lim[aã]o|muruci|tapereb[aá]|uxi|pupunha|fruta|cacau|castanha/, "frutas"],
];

const num = (s: string) => Number(s.replace(",", "."));

/** Resposta curta para o que não é peixe inteiro (açaí, camarão, posta, filé…). */
export const SO_PEIXE_INTEIRO = "Por enquanto a Katuu vende só peixe inteiro. Mande, por exemplo: pescada 10 kg 18 2h";

/** Nome que não está na lista de peixes: pode ser um peixe que a gente ainda não conhece. */
export const PEIXE_DESCONHECIDO =
  "Não reconheci esse peixe. Por enquanto a Katuu vende só peixe inteiro. Se for peixe, comece com a palavra peixe. Ex: peixe aruanã 10 kg 12 2h";

/** Posta e filé são pescado beneficiado (precisa de inspeção): ficam fora da vitrine. */
const BENEFICIADO = /^(postas?|fil[eé]s?|filet(s|e|es)?|fil[eé]zinho|fileteado)$/;
/** Pescado que não é peixe (crustáceo, marisco): também fica fora. */
const NAO_PEIXE = /(^|\s)(caranguejos?|siris?|mexilh|ostras?|sururu|turu)/;

/** É algo que a Katuu não vende (posta, filé, caranguejo…), mesmo vindo do rio? */
function foraDaVitrine(produto: string): boolean {
  return NAO_PEIXE.test(produto) || produto.split(" ").some((p) => BENEFICIADO.test(p));
}

/** Adivinha a categoria pelo nome do produto ("tambaqui" → peixe). */
export function adivinharCategoria(produto: string): Categoria {
  const t = produto.toLowerCase();
  return PALAVRAS_CATEGORIA.find(([re]) => re.test(t))?.[1] ?? "outros";
}

function unidadeDe(token: string): string | null {
  for (const [re, u] of UNIDADES) if (re.test(token)) return u;
  return null;
}

/** Belém é UTC-3 o ano todo (sem horário de verão). */
const FUSO_BELEM_MS = -3 * 3600_000;

/** soPeixe: a mensagem foi entendida, mas não é peixe inteiro (responder só isso, sem a ajuda inteira). */
export type ErroMensagem = { erro: string; soPeixe?: boolean };

export function interpretarMensagem(texto: string, agora = new Date()): OfertaInterpretada | ErroMensagem {
  let t = texto.toLowerCase().normalize("NFC").replace(/\s+/g, " ").trim();

  // Prazo: "até 18h", "ate 17:30", "até as 18"
  let expiraEm: Date | null = null;
  const ate = t.match(/(?:^|\s)at[eé]\s+(?:[àa]s?\s+)?(\d{1,2})(?:[:h](\d{2}))?\s*h?/);
  if (ate) {
    const h = Number(ate[1]);
    const m = Number(ate[2] ?? 0);
    const local = new Date(agora.getTime() + FUSO_BELEM_MS);
    local.setUTCHours(h, m, 0, 0);
    let alvo = local.getTime() - FUSO_BELEM_MS;
    if (alvo <= agora.getTime()) alvo += 24 * 3600_000; // "até 8h" depois das 8 = amanhã
    expiraEm = new Date(alvo);
    t = t.replace(ate[0], " ");
  } else {
    const dur = t.match(/(?:^|\s)(\d{1,2})\s*(?:h|hs|hrs?|horas?)(?=\s|$)/);
    if (dur) {
      expiraEm = new Date(agora.getTime() + Number(dur[1]) * 3600_000);
      t = t.replace(dur[0], " ");
    }
  }
  expiraEm ??= new Date(agora.getTime() + 4 * 3600_000);

  // Quantidade + unidade: "10kg", "10 kg", "20 litros"
  let quantidade: number | null = null;
  let unidade = "kg";
  const tokens = t.replace(/r\$\s*/g, "r$ ").split(" ").filter(Boolean);
  const resto: string[] = [];
  let preco: number | null = null;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const colado = tok.match(/^(\d+(?:[.,]\d+)?)([a-zçã]+)$/);
    if (quantidade === null && colado && unidadeDe(colado[2])) {
      quantidade = num(colado[1]);
      unidade = unidadeDe(colado[2])!;
      continue;
    }
    if (/^\d+(?:[.,]\d+)?$/.test(tok)) {
      const prox = tokens[i + 1] ?? "";
      const u = unidadeDe(prox);
      if (quantidade === null && u) {
        quantidade = num(tok);
        unidade = u;
        i++;
        continue;
      }
      if (preco === null) {
        preco = num(tok);
        if (/^(reais|real|conto|contos)$/.test(prox)) i++;
        continue;
      }
    }
    if (tok === "r$" || /^(reais|real|o|a|por|cada|de)$/.test(tok)) continue;
    if (preco === null && quantidade === null) resto.push(tok);
  }

  const produto = resto.join(" ").trim();
  if (!produto) return { erro: "Não entendi qual é o peixe." };

  // Só peixe inteiro: avisa antes de cobrar quantidade e preço
  const categoria = adivinharCategoria(produto);
  if (foraDaVitrine(produto) || (categoria !== "peixe" && categoria !== "outros")) return { erro: SO_PEIXE_INTEIRO, soPeixe: true };
  if (categoria !== "peixe") return { erro: PEIXE_DESCONHECIDO, soPeixe: true };

  if (quantidade === null || quantidade <= 0) return { erro: "Faltou a quantidade (ex: 10 kg)." };
  if (preco === null || preco <= 0) return { erro: "Faltou o preço (ex: 18 reais)." };

  const nome = produto.charAt(0).toUpperCase() + produto.slice(1);
  return { produto: nome, categoria, quantidade, unidade, preco, expiraEm };
}
