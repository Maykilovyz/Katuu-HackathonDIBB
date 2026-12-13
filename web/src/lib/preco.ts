/**
 * Preço dinâmico: cai linearmente do preço inicial até o mínimo
 * conforme o prazo da oferta se aproxima do fim.
 * Mesma regra da função SQL public.preco_atual().
 */
export function precoAtual(
  o: { preco_inicial: number; preco_minimo: number; criada_em: string; expira_em: string },
  agora: number,
): number {
  const ini = new Date(o.criada_em).getTime();
  const fim = new Date(o.expira_em).getTime();
  const total = fim - ini;
  const progresso = total > 0 ? Math.min(1, Math.max(0, (agora - ini) / total)) : 1;
  const valor = Number(o.preco_inicial) - (Number(o.preco_inicial) - Number(o.preco_minimo)) * progresso;
  return Math.round(valor * 100) / 100;
}

/** Percentual de desconto em relação ao preço inicial. */
export function desconto(inicial: number, atual: number): number {
  if (inicial <= 0) return 0;
  return Math.round((1 - atual / inicial) * 100);
}

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatarReais = (v: number) => reais.format(Number(v));

const reaisCurto = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
/** "R$ 123", para números em destaque com pouco espaço. */
export const formatarReaisCurto = (v: number) => reaisCurto.format(Math.round(Number(v)));

const PLURAIS: Record<string, string> = {
  litro: "litros",
  unidade: "unidades",
  maço: "maços",
  cambada: "cambadas",
  saca: "sacas",
  paneiro: "paneiros",
};

/** "3 litros", "1 litro", "2 kg" */
export function unidadeQtd(unidade: string, qtd: number): string {
  return Number(qtd) > 1 ? (PLURAIS[unidade] ?? unidade) : unidade;
}

const FEMININAS = new Set(["unidade", "cambada", "saca"]);
/** "o kg", "o litro", "a unidade" — para "R$ 10,00 o kg". */
export function porUnidade(unidade: string): string {
  return `${FEMININAS.has(unidade) ? "a" : "o"} ${unidade}`;
}

export function formatarQtd(v: number): string {
  return Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** "2h 15min", "12min", "encerrada" */
export function tempoRestante(expiraEm: string, agora: number): string {
  const ms = new Date(expiraEm).getTime() - agora;
  if (ms <= 0) return "encerrada";
  const min = Math.floor(ms / 60000);
  if (min < 1) return "menos de 1min";
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  return resto ? `${h}h ${resto}min` : `${h}h`;
}

/** "há 3h", "há 20min" */
export function haQuantoTempo(data: string, agora: number): string {
  const min = Math.floor((agora - new Date(data).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  return `há ${Math.floor(h / 24)}d`;
}

export function formatarHora(data: string): string {
  return new Date(data).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/** "800 m", "1,2 km", "12 km" */
export function formatarDistancia(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
  if (km < 10) return `${km.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
  return `${Math.round(km)} km`;
}

/** O preço já baixou o bastante para valer mostrar o "de R$ X" riscado? */
export function precoBaixou(inicial: number, atual: number): boolean {
  return Number(inicial) - atual >= 0.5;
}
