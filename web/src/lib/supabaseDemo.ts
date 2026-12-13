"use client";

import { valoresEstimados } from "./agendamento";
import { distanciaKm } from "./geo";
import { precoAtual } from "./preco";
import type {
  Agendamento,
  Especie,
  FormaEntrega,
  Oferta,
  OfertaProxima,
  Produtor,
  Reserva,
  ReservaAgendada,
  Rota,
} from "./tipos";

interface AvaliacaoRow {
  id: string;
  reserva_id: string;
  produtor_id: string;
  cliente_id: string;
  nota: number;
  comentario: string | null;
  criada_em: string;
}

interface BancoDemo {
  produtores: Produtor[];
  especies: Especie[];
  rotas: Rota[];
  agendamentos: Agendamento[];
  ofertas: Oferta[];
  reservas: Reserva[];
  reservas_agendadas: ReservaAgendada[];
  avaliacoes: AvaliacaoRow[];
}

type NomeTabela = keyof BancoDemo | "produtores_com_nota";
type ErroDemo = { message: string; code?: string };
type RespostaDemo<T = unknown> = { data: T; error: ErroDemo | null; count?: number | null };

interface OuvinteRealtime {
  canal: object;
  table?: string;
  event?: string;
  filter?: string;
  callback: (payload: unknown) => void;
}

const CHAVE_DB = "katuu_demo_db_v1";
const CHAVE_SESSAO = "katuu_demo_session_v1";
const CHAVE_FOTOS = "katuu_demo_fotos_v1";
const FUSO_BELEM = "America/Belem";
const HORA_MS = 3_600_000;
const MIN_MS = 60_000;

let bancoMemoria: BancoDemo | null = null;
let userIdMemoria: string | null = null;
const fotosMemoria = new Map<string, string>();
const ouvintes = new Set<OuvinteRealtime>();
let storageListenerRegistrado = false;

function noNavegador(): boolean {
  return typeof window !== "undefined";
}

function gerarUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function gerarCodigoRetirada(): string {
  return String(Math.floor(Math.random() * 10000)).padStart(4, "0");
}

function arredondar2(v: number): number {
  return Math.round(Number((v * 100).toPrecision(12))) / 100;
}

/** "AAAA-MM-DD" de hoje + N dias no fuso America/Belem. */
function diaBelemMais(dias: number, agora: Date = new Date()): string {
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_BELEM,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  const [a, m, d] = hoje.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1, d + dias, 12));
  return alvo.toISOString().slice(0, 10);
}

function criarSeed(agoraMs = Date.now()): BancoDemo {
  const agora = new Date(agoraMs);
  const criado = agora.toISOString();
  const amanha = diaBelemMais(1, agora);
  const depoisAmanha = diaBelemMais(2, agora);

  const produtores: Produtor[] = [
    {
      id: "11111111-0000-0000-0000-000000000001",
      user_id: null,
      nome: "Seu Raimundo",
      telefone: "+5591900000001",
      tipo: "pescador",
      comunidade: "Ver-o-Peso",
      descricao: "Pesca no rio Guamá há 30 anos. Desembarca toda madrugada na Pedra do Peixe.",
      foto_url: null,
      lat: -1.4526,
      lng: -48.5036,
      criado_em: criado,
    },
    {
      id: "11111111-0000-0000-0000-000000000002",
      user_id: null,
      nome: "Dona Socorro",
      telefone: "+5591900000002",
      tipo: "ribeirinho",
      comunidade: "Ilha do Combu",
      descricao: "Pesca de malhadeira no furo do Combu e atravessa de barco até o Ver-o-Peso.",
      foto_url: null,
      lat: -1.493,
      lng: -48.463,
      criado_em: criado,
    },
    {
      id: "11111111-0000-0000-0000-000000000003",
      user_id: null,
      nome: "Seu Manoel",
      telefone: "+5591900000003",
      tipo: "pescador",
      comunidade: "Mosqueiro",
      descricao: "Pescador artesanal da baía do Marajó. Traz o peixe inteiro no gelo, na caixa de isopor.",
      foto_url: null,
      lat: -1.165,
      lng: -48.47,
      criado_em: criado,
    },
    {
      id: "11111111-0000-0000-0000-000000000004",
      user_id: null,
      nome: "Seu Zeca",
      telefone: "+5591900000004",
      tipo: "pescador",
      comunidade: "Icoaraci",
      descricao: "Pesca de rede na baía do Guajará e desembarca no trapiche de Icoaraci.",
      foto_url: null,
      lat: -1.299,
      lng: -48.48,
      criado_em: criado,
    },
    {
      id: "11111111-0000-0000-0000-000000000005",
      user_id: null,
      nome: "Dona Lúcia",
      telefone: "+5591900000005",
      tipo: "ribeirinho",
      comunidade: "Outeiro",
      descricao: "Pesca com a família nos furos de Outeiro. Peixe inteiro, limpo e no gelo.",
      foto_url: null,
      lat: -1.277,
      lng: -48.465,
      criado_em: criado,
    },
  ];

  const especies: Especie[] = [
    {
      id: "22222222-0000-0000-0000-000000000001",
      nome: "Pescada amarela",
      peso_min_kg: 1.5,
      peso_max_kg: 3.0,
      em_defeso: false,
      observacao: "Conferir o defeso na portaria vigente antes de abrir reservas.",
      ordem: 1,
      foto_url: "/peixes/pescada-amarela.jpg",
    },
    {
      id: "22222222-0000-0000-0000-000000000002",
      nome: "Tambaqui",
      peso_min_kg: 2.0,
      peso_max_kg: 3.0,
      em_defeso: false,
      observacao: "Conferir o defeso na portaria vigente antes de abrir reservas.",
      ordem: 2,
      foto_url: "/peixes/tambaqui.jpg",
    },
    {
      id: "22222222-0000-0000-0000-000000000003",
      nome: "Dourada",
      peso_min_kg: 4.0,
      peso_max_kg: 8.0,
      em_defeso: false,
      observacao: "Conferir o defeso na portaria vigente antes de abrir reservas.",
      ordem: 3,
      foto_url: "/peixes/dourada.jpg",
    },
  ];

  const rotas: Rota[] = [
    {
      id: "33333333-0000-0000-0000-000000000001",
      nome: "Rota Centro",
      bairros: ["Cidade Velha", "Campina", "Reduto", "Umarizal", "Nazaré"],
      janela_entrega: "8h às 11h",
      taxa_entrega: 8.0,
      ativa: true,
    },
  ];

  const agendamentos: Agendamento[] = [
    {
      id: "44444444-0000-0000-0000-000000000001",
      produtor_id: "11111111-0000-0000-0000-000000000001",
      especie_id: "22222222-0000-0000-0000-000000000001",
      dia_coleta: amanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 40,
      quantidade_reservada_kg: 0,
      preco_kg: 13.0,
      origem: "rio Guamá",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      rota_id: "33333333-0000-0000-0000-000000000001",
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000002",
      produtor_id: "11111111-0000-0000-0000-000000000002",
      especie_id: "22222222-0000-0000-0000-000000000002",
      dia_coleta: amanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 30,
      quantidade_reservada_kg: 0,
      preco_kg: 16.0,
      origem: "furo do Combu",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      rota_id: null,
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000003",
      produtor_id: "11111111-0000-0000-0000-000000000004",
      especie_id: "22222222-0000-0000-0000-000000000003",
      dia_coleta: amanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 50,
      quantidade_reservada_kg: 0,
      preco_kg: 20.0,
      origem: "baía do Guajará",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      rota_id: "33333333-0000-0000-0000-000000000001",
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000004",
      produtor_id: "11111111-0000-0000-0000-000000000003",
      especie_id: "22222222-0000-0000-0000-000000000001",
      dia_coleta: amanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 25,
      quantidade_reservada_kg: 0,
      preco_kg: 13.0,
      origem: "baía do Marajó",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      rota_id: null,
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000005",
      produtor_id: "11111111-0000-0000-0000-000000000005",
      especie_id: "22222222-0000-0000-0000-000000000002",
      dia_coleta: amanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 20,
      quantidade_reservada_kg: 0,
      preco_kg: 16.0,
      origem: "rio Maguari",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      rota_id: "33333333-0000-0000-0000-000000000001",
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000006",
      produtor_id: "11111111-0000-0000-0000-000000000001",
      especie_id: "22222222-0000-0000-0000-000000000003",
      dia_coleta: depoisAmanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 60,
      quantidade_reservada_kg: 0,
      preco_kg: 20.0,
      origem: "rio Guamá",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      rota_id: "33333333-0000-0000-0000-000000000001",
      status: "aberto",
      criado_em: criado,
    },
    {
      id: "44444444-0000-0000-0000-000000000007",
      produtor_id: "11111111-0000-0000-0000-000000000002",
      especie_id: "22222222-0000-0000-0000-000000000001",
      dia_coleta: depoisAmanha,
      coleta_inicio: "06:00:00",
      coleta_fim: "09:00:00",
      quantidade_prevista_kg: 35,
      quantidade_reservada_kg: 0,
      preco_kg: 13.0,
      origem: "furo do Combu",
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      rota_id: null,
      status: "aberto",
      criado_em: criado,
    },
  ];

  const ofertas: Oferta[] = [
    {
      id: "55555555-0000-0000-0000-000000000001",
      produtor_id: "11111111-0000-0000-0000-000000000001",
      produto: "Pescada amarela inteira",
      categoria: "peixe",
      foto_url: "/peixes/pescada-amarela.jpg",
      unidade: "kg",
      quantidade: 12,
      quantidade_disponivel: 12,
      preco_inicial: 18.0,
      preco_minimo: 11.0,
      origem: "rio Guamá",
      colhido_em: new Date(agoraMs - 5 * HORA_MS).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      criada_em: new Date(agoraMs - 1 * HORA_MS).toISOString(),
      expira_em: new Date(agoraMs + 3 * HORA_MS).toISOString(),
    },
    {
      id: "55555555-0000-0000-0000-000000000002",
      produtor_id: "11111111-0000-0000-0000-000000000002",
      produto: "Pratiqueira",
      categoria: "peixe",
      foto_url: "/peixes/pratiqueira.jpg",
      unidade: "kg",
      quantidade: 8,
      quantidade_disponivel: 8,
      preco_inicial: 12.0,
      preco_minimo: 7.0,
      origem: "furo do Combu",
      colhido_em: new Date(agoraMs - 4 * HORA_MS).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      criada_em: new Date(agoraMs - 2 * HORA_MS).toISOString(),
      expira_em: new Date(agoraMs + 2 * HORA_MS).toISOString(),
    },
    {
      id: "55555555-0000-0000-0000-000000000003",
      produtor_id: "11111111-0000-0000-0000-000000000004",
      produto: "Dourada inteira",
      categoria: "peixe",
      foto_url: "/peixes/dourada.jpg",
      unidade: "kg",
      quantidade: 15,
      quantidade_disponivel: 15,
      preco_inicial: 28.0,
      preco_minimo: 18.0,
      origem: "baía do Guajará",
      colhido_em: new Date(agoraMs - 6 * HORA_MS).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      criada_em: new Date(agoraMs - 1 * HORA_MS).toISOString(),
      expira_em: new Date(agoraMs + 90 * MIN_MS).toISOString(),
    },
    {
      id: "55555555-0000-0000-0000-000000000004",
      produtor_id: "11111111-0000-0000-0000-000000000003",
      produto: "Pescada amarela inteira",
      categoria: "peixe",
      foto_url: "/peixes/pescada-amarela.jpg",
      unidade: "kg",
      quantidade: 10,
      quantidade_disponivel: 10,
      preco_inicial: 18.0,
      preco_minimo: 11.0,
      origem: "baía do Marajó",
      colhido_em: new Date(agoraMs - 5 * HORA_MS).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      criada_em: new Date(agoraMs - 30 * MIN_MS).toISOString(),
      expira_em: new Date(agoraMs + 4 * HORA_MS).toISOString(),
    },
    {
      id: "55555555-0000-0000-0000-000000000005",
      produtor_id: "11111111-0000-0000-0000-000000000005",
      produto: "Tambaqui inteiro",
      categoria: "peixe",
      foto_url: "/peixes/tambaqui.jpg",
      unidade: "kg",
      quantidade: 10,
      quantidade_disponivel: 10,
      preco_inicial: 22.0,
      preco_minimo: 14.0,
      origem: "rio Maguari",
      colhido_em: new Date(agoraMs - 3 * HORA_MS).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      criada_em: new Date(agoraMs - 3 * HORA_MS).toISOString(),
      expira_em: new Date(agoraMs + 6 * HORA_MS).toISOString(),
    },
  ];

  return {
    produtores,
    especies,
    rotas,
    agendamentos,
    ofertas,
    reservas: [],
    reservas_agendadas: [],
    avaliacoes: [],
  };
}

/** Mantém os itens de demonstração sempre com datas futuras em America/Belem. */
function renovarDatasDemo(db: BancoDemo): boolean {
  let mudou = false;
  const hoje = diaBelemMais(0);
  const amanha = diaBelemMais(1);
  const depoisAmanha = diaBelemMais(2);

  for (const ag of db.agendamentos) {
    if (ag.id.startsWith("44444444-") && ag.dia_coleta <= hoje) {
      const ehDepois = ag.id.endsWith("0006") || ag.id.endsWith("0007");
      ag.dia_coleta = ehDepois ? depoisAmanha : amanha;
      mudou = true;
    }
  }

  const agoraMs = Date.now();
  const ofertasDemo = db.ofertas.filter((o) => o.id.startsWith("55555555-"));
  const todasExpiradas =
    ofertasDemo.length > 0 && ofertasDemo.every((o) => new Date(o.expira_em).getTime() <= agoraMs);
  if (todasExpiradas) {
    const frescas = new Map(criarSeed(agoraMs).ofertas.map((o) => [o.id, o]));
    for (const o of ofertasDemo) {
      const nova = frescas.get(o.id);
      if (nova) {
        o.colhido_em = nova.colhido_em;
        o.criada_em = nova.criada_em;
        o.expira_em = nova.expira_em;
        o.quantidade_disponivel = o.quantidade;
        mudou = true;
      }
    }
  }
  return mudou;
}

function carregarBanco(): BancoDemo {
  if (bancoMemoria) {
    if (renovarDatasDemo(bancoMemoria)) salvarBanco(bancoMemoria);
    return bancoMemoria;
  }
  if (noNavegador()) {
    try {
      const salvo = window.localStorage.getItem(CHAVE_DB);
      if (salvo) {
        const parsed = JSON.parse(salvo) as Partial<BancoDemo>;
        const seed = criarSeed();
        bancoMemoria = {
          produtores: Array.isArray(parsed.produtores) ? parsed.produtores : seed.produtores,
          especies: Array.isArray(parsed.especies) ? parsed.especies : seed.especies,
          rotas: Array.isArray(parsed.rotas) ? parsed.rotas : seed.rotas,
          agendamentos: Array.isArray(parsed.agendamentos) ? parsed.agendamentos : seed.agendamentos,
          ofertas: Array.isArray(parsed.ofertas) ? parsed.ofertas : seed.ofertas,
          reservas: Array.isArray(parsed.reservas) ? parsed.reservas : [],
          reservas_agendadas: Array.isArray(parsed.reservas_agendadas) ? parsed.reservas_agendadas : [],
          avaliacoes: Array.isArray(parsed.avaliacoes) ? parsed.avaliacoes : [],
        };
        if (renovarDatasDemo(bancoMemoria)) salvarBanco(bancoMemoria);
        return bancoMemoria;
      }
    } catch {
      // localStorage indisponível ou corrompido: recria seed em memória
    }
  }
  bancoMemoria = criarSeed();
  salvarBanco(bancoMemoria);
  return bancoMemoria;
}

function salvarBanco(db: BancoDemo): void {
  bancoMemoria = db;
  if (!noNavegador()) return;
  try {
    window.localStorage.setItem(CHAVE_DB, JSON.stringify(db));
  } catch {
    // Sem espaço ou modo privado: continua funcionando em memória
  }
}

function lerUserId(): string | null {
  if (userIdMemoria) return userIdMemoria;
  if (noNavegador()) {
    try {
      const id = window.localStorage.getItem(CHAVE_SESSAO);
      if (id) {
        userIdMemoria = id;
        return id;
      }
    } catch {
      // ignora
    }
  }
  return null;
}

function gravarUserId(id: string): void {
  userIdMemoria = id;
  if (!noNavegador()) return;
  try {
    window.localStorage.setItem(CHAVE_SESSAO, id);
  } catch {
    // ignora
  }
}

function lerMapaFotos(): Record<string, string> {
  if (!noNavegador()) return {};
  try {
    const bruto = window.localStorage.getItem(CHAVE_FOTOS);
    return bruto ? (JSON.parse(bruto) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function salvarFoto(caminho: string, dataUrl: string): void {
  fotosMemoria.set(caminho, dataUrl);
  if (!noNavegador()) return;
  try {
    const mapa = lerMapaFotos();
    mapa[caminho] = dataUrl;
    window.localStorage.setItem(CHAVE_FOTOS, JSON.stringify(mapa));
  } catch {
    // Se exceder cota do localStorage, mantém em memória
  }
}

function obterFoto(caminho: string): string {
  const emMem = fotosMemoria.get(caminho);
  if (emMem) return emMem;
  const mapa = lerMapaFotos();
  if (mapa[caminho]) {
    fotosMemoria.set(caminho, mapa[caminho]);
    return mapa[caminho];
  }
  return "/peixes/pescada-amarela.jpg";
}

function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    if (typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else resolve(typeof URL !== "undefined" ? URL.createObjectURL(blob) : "/peixes/pescada-amarela.jpg");
      };
      reader.onerror = () =>
        resolve(typeof URL !== "undefined" ? URL.createObjectURL(blob) : "/peixes/pescada-amarela.jpg");
      reader.readAsDataURL(blob);
      return;
    }
    resolve("/peixes/pescada-amarela.jpg");
  });
}

function notificarRealtime(tabela: string, evento: "INSERT" | "UPDATE" | "DELETE", registro?: Record<string, unknown>) {
  const disparar = () => {
    for (const o of ouvintes) {
      if (o.table && o.table !== tabela) continue;
      if (o.event && o.event !== "*" && o.event !== evento) continue;
      if (o.filter && registro) {
        const m = /^([^=]+)=eq\.(.+)$/.exec(o.filter);
        if (m && String(registro[m[1]] ?? "") !== m[2]) continue;
      }
      try {
        o.callback({ eventType: evento, table: tabela, new: registro ?? {}, old: {} });
      } catch {
        // ignora erro do ouvinte
      }
    }
  };
  if (typeof queueMicrotask === "function") queueMicrotask(disparar);
  else setTimeout(disparar, 0);
}

function registrarSyncEntreAbas() {
  if (!noNavegador() || storageListenerRegistrado) return;
  storageListenerRegistrado = true;
  window.addEventListener("storage", (e) => {
    if (e.key !== CHAVE_DB) return;
    bancoMemoria = null;
    carregarBanco();
    for (const tabela of ["ofertas", "reservas", "agendamentos", "reservas_agendadas"]) {
      notificarRealtime(tabela, "UPDATE");
    }
  });
}

function produtoresComNota(db: BancoDemo): Produtor[] {
  return db.produtores.map((p) => {
    const avals = db.avaliacoes.filter((a) => a.produtor_id === p.id);
    const total = avals.length;
    const media = total ? Math.round((avals.reduce((s, a) => s + Number(a.nota), 0) / total) * 10) / 10 : 0;
    return { ...p, nota_media: media, total_avaliacoes: total };
  });
}

function obterCaminho(obj: Record<string, unknown>, caminho: string): unknown {
  if (!caminho.includes(".")) return obj[caminho];
  let atual: unknown = obj;
  for (const parte of caminho.split(".")) {
    if (atual == null || typeof atual !== "object") return undefined;
    atual = (atual as Record<string, unknown>)[parte];
  }
  return atual;
}

function enriquecerLinha(
  tabela: NomeTabela,
  linha: Record<string, unknown>,
  selectStr: string,
  db: BancoDemo,
): Record<string, unknown> | null {
  const copia: Record<string, unknown> = { ...linha };

  if (tabela === "agendamentos") {
    if (selectStr.includes("especies")) {
      copia.especies = db.especies.find((e) => e.id === linha.especie_id) ?? null;
    }
    if (selectStr.includes("produtores")) {
      const p = db.produtores.find((pr) => pr.id === linha.produtor_id) ?? null;
      copia.produtores = p ? { id: p.id, nome: p.nome, comunidade: p.comunidade, telefone: p.telefone } : null;
    }
    if (selectStr.includes("rotas")) {
      copia.rotas = linha.rota_id ? (db.rotas.find((r) => r.id === linha.rota_id) ?? null) : null;
    }
  } else if (tabela === "reservas_agendadas") {
    if (selectStr.includes("agendamentos")) {
      const ag = db.agendamentos.find((a) => a.id === linha.agendamento_id) ?? null;
      copia.agendamentos = ag
        ? enriquecerLinha("agendamentos", ag as unknown as Record<string, unknown>, selectStr, db)
        : null;
    }
  } else if (tabela === "ofertas") {
    if (selectStr.includes("produtores")) {
      copia.produtores = produtoresComNota(db).find((p) => p.id === linha.produtor_id) ?? null;
    }
  } else if (tabela === "reservas") {
    if (selectStr.includes("ofertas")) {
      const of = db.ofertas.find((o) => o.id === linha.oferta_id) ?? null;
      if (!of && selectStr.includes("ofertas!inner")) return null;
      if (of) {
        const ofertaObj: Record<string, unknown> = { ...of };
        if (selectStr.includes("produtores")) {
          const p = db.produtores.find((pr) => pr.id === of.produtor_id) ?? null;
          ofertaObj.produtores = p ? { id: p.id, nome: p.nome, telefone: p.telefone, comunidade: p.comunidade } : null;
        }
        copia.ofertas = ofertaObj;
      } else {
        copia.ofertas = null;
      }
    }
  }

  return copia;
}

type FiltroFn = (row: Record<string, unknown>) => boolean;

class DemoQueryBuilder implements PromiseLike<RespostaDemo> {
  private tabela: NomeTabela;
  private acao: "select" | "insert" | "update" | "delete" = "select";
  private selectStr = "*";
  private selectOpts?: { count?: "exact"; head?: boolean };
  private payload: unknown = null;
  private filtros: FiltroFn[] = [];
  private ordenacoes: Array<{ col: string; ascending: boolean }> = [];
  private limite: number | null = null;
  private modoSingle: "none" | "single" | "maybeSingle" = "none";

  constructor(tabela: NomeTabela) {
    this.tabela = tabela;
  }

  select(colunas = "*", opts?: { count?: "exact"; head?: boolean }) {
    this.selectStr = colunas;
    this.selectOpts = opts;
    return this;
  }

  insert(valores: Record<string, unknown> | Array<Record<string, unknown>>) {
    this.acao = "insert";
    this.payload = valores;
    return this;
  }

  update(patch: Record<string, unknown>, opts?: { count?: "exact" }) {
    this.acao = "update";
    this.payload = patch;
    if (opts) this.selectOpts = opts;
    return this;
  }

  delete() {
    this.acao = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filtros.push((row) => obterCaminho(row, col) === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filtros.push((row) => obterCaminho(row, col) !== val);
    return this;
  }

  gt(col: string, val: unknown) {
    this.filtros.push((row) => {
      const v = obterCaminho(row, col);
      if (v == null || val == null) return false;
      if (typeof v === "number" || typeof val === "number") return Number(v) > Number(val);
      return String(v) > String(val);
    });
    return this;
  }

  gte(col: string, val: unknown) {
    this.filtros.push((row) => {
      const v = obterCaminho(row, col);
      if (v == null || val == null) return false;
      if (typeof v === "number" || typeof val === "number") return Number(v) >= Number(val);
      return String(v) >= String(val);
    });
    return this;
  }

  lt(col: string, val: unknown) {
    this.filtros.push((row) => {
      const v = obterCaminho(row, col);
      if (v == null || val == null) return false;
      if (typeof v === "number" || typeof val === "number") return Number(v) < Number(val);
      return String(v) < String(val);
    });
    return this;
  }

  lte(col: string, val: unknown) {
    this.filtros.push((row) => {
      const v = obterCaminho(row, col);
      if (v == null || val == null) return false;
      if (typeof v === "number" || typeof val === "number") return Number(v) <= Number(val);
      return String(v) <= String(val);
    });
    return this;
  }

  not(col: string, op: string, val: unknown) {
    this.filtros.push((row) => {
      const v = obterCaminho(row, col);
      if (op === "is" && val === null) return v !== null && v !== undefined;
      if (op === "eq") return v !== val;
      return true;
    });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.ordenacoes.push({ col, ascending: opts?.ascending ?? true });
    return this;
  }

  limit(n: number) {
    this.limite = n;
    return this;
  }

  single() {
    this.modoSingle = "single";
    return this;
  }

  maybeSingle() {
    this.modoSingle = "maybeSingle";
    return this;
  }

  private executar(): RespostaDemo {
    const db = carregarBanco();
    const agoraIso = new Date().toISOString();

    if (this.acao === "insert") {
      if (this.tabela === "produtores_com_nota") {
        return { data: null, error: { message: "Não é possível inserir na view produtores_com_nota" } };
      }
      const lista = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Array<Record<string, unknown>>;
      const inseridos: Record<string, unknown>[] = [];

      for (const item of lista) {
        if (this.tabela === "produtores") {
          const tel = item.telefone ? String(item.telefone) : null;
          if (tel && db.produtores.some((p) => p.telefone === tel)) {
            return { data: null, error: { code: "23505", message: "Esse WhatsApp já tem cadastro." } };
          }
          const novo: Produtor = {
            id: String(item.id ?? gerarUuid()),
            user_id: (item.user_id as string | null) ?? lerUserId(),
            nome: String(item.nome ?? "").trim(),
            telefone: tel,
            tipo: (item.tipo as Produtor["tipo"]) ?? "pescador",
            comunidade: (item.comunidade as string | null) ?? null,
            descricao: (item.descricao as string | null) ?? null,
            foto_url: (item.foto_url as string | null) ?? null,
            lat: Number(item.lat ?? -1.4526),
            lng: Number(item.lng ?? -48.5036),
            criado_em: String(item.criado_em ?? agoraIso),
          };
          db.produtores.push(novo);
          inseridos.push(novo as unknown as Record<string, unknown>);
          notificarRealtime("produtores", "INSERT", novo as unknown as Record<string, unknown>);
        } else if (this.tabela === "ofertas") {
          const qtd = Number(item.quantidade ?? 0);
          const nova: Oferta = {
            id: String(item.id ?? gerarUuid()),
            produtor_id: String(item.produtor_id),
            produto: String(item.produto ?? "").trim(),
            categoria: (item.categoria as Oferta["categoria"]) ?? "peixe",
            foto_url: (item.foto_url as string | null) ?? null,
            unidade: String(item.unidade ?? "kg"),
            quantidade: qtd,
            quantidade_disponivel: Number(item.quantidade_disponivel ?? qtd),
            preco_inicial: Number(item.preco_inicial ?? 0),
            preco_minimo: Number(item.preco_minimo ?? 0),
            origem: (item.origem as string | null) ?? null,
            colhido_em: (item.colhido_em as string | null) ?? agoraIso,
            ponto_retirada: (item.ponto_retirada as string | null) ?? null,
            aceita_entrega: Boolean(item.aceita_entrega),
            criada_em: String(item.criada_em ?? agoraIso),
            expira_em: String(item.expira_em ?? new Date(Date.now() + 3 * HORA_MS).toISOString()),
          };
          db.ofertas.push(nova);
          inseridos.push(nova as unknown as Record<string, unknown>);
          notificarRealtime("ofertas", "INSERT", nova as unknown as Record<string, unknown>);
        } else if (this.tabela === "avaliacoes") {
          const resId = String(item.reserva_id);
          if (db.avaliacoes.some((a) => a.reserva_id === resId)) {
            return { data: null, error: { code: "23505", message: "Avaliação já enviada." } };
          }
          const nova: AvaliacaoRow = {
            id: String(item.id ?? gerarUuid()),
            reserva_id: resId,
            produtor_id: String(item.produtor_id),
            cliente_id: String(item.cliente_id ?? lerUserId() ?? ""),
            nota: Number(item.nota),
            comentario: (item.comentario as string | null) ?? null,
            criada_em: String(item.criada_em ?? agoraIso),
          };
          db.avaliacoes.push(nova);
          inseridos.push(nova as unknown as Record<string, unknown>);
          notificarRealtime("avaliacoes", "INSERT", nova as unknown as Record<string, unknown>);
        } else {
          const tabelaArr = db[this.tabela] as unknown as Array<Record<string, unknown>>;
          const novo = { id: gerarUuid(), ...item };
          tabelaArr.push(novo);
          inseridos.push(novo);
          notificarRealtime(this.tabela, "INSERT", novo);
        }
      }

      salvarBanco(db);
      if (this.modoSingle === "single" || this.modoSingle === "maybeSingle") {
        return { data: inseridos[0] ?? null, error: null };
      }
      return { data: inseridos, error: null };
    }

    if (this.acao === "update") {
      if (this.tabela === "produtores_com_nota") {
        return { data: null, error: { message: "Não é possível atualizar a view produtores_com_nota" } };
      }
      const patch = (this.payload ?? {}) as Record<string, unknown>;
      const tabelaArr = db[this.tabela] as unknown as Array<Record<string, unknown>>;
      const atualizados: Record<string, unknown>[] = [];
      for (const row of tabelaArr) {
        if (this.filtros.every((f) => f(row))) {
          Object.assign(row, patch);
          atualizados.push(row);
          notificarRealtime(this.tabela, "UPDATE", row);
        }
      }
      salvarBanco(db);
      return {
        data: this.modoSingle === "none" ? atualizados : (atualizados[0] ?? null),
        error: null,
        count: this.selectOpts?.count === "exact" ? atualizados.length : null,
      };
    }

    if (this.acao === "delete") {
      if (this.tabela === "produtores_com_nota") {
        return { data: null, error: { message: "Não é possível remover da view produtores_com_nota" } };
      }
      const tabelaArr = db[this.tabela] as unknown as Array<Record<string, unknown>>;
      const removidos: Record<string, unknown>[] = [];
      for (let i = tabelaArr.length - 1; i >= 0; i--) {
        if (this.filtros.every((f) => f(tabelaArr[i]))) {
          const [rem] = tabelaArr.splice(i, 1);
          removidos.push(rem);
          notificarRealtime(this.tabela, "DELETE", rem);
        }
      }
      salvarBanco(db);
      return { data: removidos, error: null };
    }

    // SELECT
    const base: Record<string, unknown>[] =
      this.tabela === "produtores_com_nota"
        ? (produtoresComNota(db) as unknown as Record<string, unknown>[])
        : ((db[this.tabela] as unknown as Record<string, unknown>[]) ?? []);

    let linhas: Record<string, unknown>[] = [];
    for (const row of base) {
      const enr = enriquecerLinha(this.tabela, row, this.selectStr, db);
      if (enr && this.filtros.every((f) => f(enr))) {
        linhas.push(enr);
      }
    }

    if (this.ordenacoes.length > 0) {
      linhas.sort((a, b) => {
        for (const { col, ascending } of this.ordenacoes) {
          const va = obterCaminho(a, col);
          const vb = obterCaminho(b, col);
          let cmp = 0;
          if (va == null && vb == null) cmp = 0;
          else if (va == null) cmp = 1;
          else if (vb == null) cmp = -1;
          else if (typeof va === "number" && typeof vb === "number") cmp = va - vb;
          else cmp = String(va).localeCompare(String(vb));
          if (cmp !== 0) return ascending ? cmp : -cmp;
        }
        return 0;
      });
    }

    const total = linhas.length;
    if (this.limite !== null) {
      linhas = linhas.slice(0, this.limite);
    }

    if (this.selectOpts?.head) {
      return { data: null, error: null, count: this.selectOpts.count === "exact" ? total : null };
    }

    if (this.modoSingle === "maybeSingle") {
      return { data: linhas[0] ?? null, error: null, count: this.selectOpts?.count === "exact" ? total : null };
    }
    if (this.modoSingle === "single") {
      if (linhas.length === 0) return { data: null, error: { message: "Registro não encontrado" } };
      return { data: linhas[0], error: null, count: this.selectOpts?.count === "exact" ? total : null };
    }

    return { data: linhas, error: null, count: this.selectOpts?.count === "exact" ? total : null };
  }

  then<TResult1 = RespostaDemo, TResult2 = never>(
    onfulfilled?: ((value: RespostaDemo) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve().then(() => this.executar()).then(onfulfilled, onrejected);
  }
}

function executarRpc(fn: string, params: Record<string, unknown> = {}): RespostaDemo {
  const db = carregarBanco();
  const agoraMs = Date.now();
  const agoraIso = new Date(agoraMs).toISOString();

  if (fn === "ofertas_proximas") {
    const pLat = Number(params.p_lat ?? -1.4526);
    const pLng = Number(params.p_lng ?? -48.5036);
    const pRaio = Number(params.p_raio_km ?? 50);
    const pCat = (params.p_categoria as string | null) ?? null;
    const produtores = new Map(produtoresComNota(db).map((p) => [p.id, p]));

    const resultado: OfertaProxima[] = [];
    for (const o of db.ofertas) {
      if (new Date(o.expira_em).getTime() <= agoraMs) continue;
      if (Number(o.quantidade_disponivel) <= 0) continue;
      if (pCat && o.categoria !== pCat) continue;
      const p = produtores.get(o.produtor_id);
      if (!p) continue;
      const km = distanciaKm({ lat: pLat, lng: pLng }, { lat: p.lat, lng: p.lng });
      if (km > pRaio) continue;
      resultado.push({
        ...o,
        preco_atual: precoAtual(o, agoraMs),
        produtor_nome: p.nome,
        produtor_tipo: p.tipo,
        produtor_comunidade: p.comunidade,
        produtor_foto_url: p.foto_url,
        produtor_nota: Number(p.nota_media ?? 0),
        produtor_avaliacoes: Number(p.total_avaliacoes ?? 0),
        lat: p.lat,
        lng: p.lng,
        distancia_km: km,
      });
    }
    resultado.sort(
      (a, b) => new Date(a.expira_em).getTime() - new Date(b.expira_em).getTime() || a.distancia_km - b.distancia_km,
    );
    return { data: resultado, error: null };
  }

  const uid = lerUserId();
  if (!uid) {
    return { data: null, error: { message: "É preciso entrar no app para continuar" } };
  }

  if (fn === "reservar") {
    const ofertaId = String(params.p_oferta_id ?? "");
    const qtd = Number(params.p_quantidade ?? 0);
    const nome = String(params.p_nome ?? "").trim();
    const telefone = params.p_telefone ? String(params.p_telefone).trim() : null;
    const entrega = ((params.p_entrega as FormaEntrega) ?? "retirada") as FormaEntrega;
    const endereco = params.p_endereco ? String(params.p_endereco).trim() : null;

    if (!(qtd > 0)) return { data: null, error: { message: "Quantidade inválida" } };
    if (!nome) return { data: null, error: { message: "Informe seu nome" } };
    const oferta = db.ofertas.find((o) => o.id === ofertaId);
    if (!oferta) return { data: null, error: { message: "Oferta não encontrada" } };
    if (new Date(oferta.expira_em).getTime() <= agoraMs) return { data: null, error: { message: "Esta oferta já encerrou" } };
    if (Number(oferta.quantidade_disponivel) < qtd) {
      return { data: null, error: { message: `Só restam ${oferta.quantidade_disponivel} ${oferta.unidade} disponíveis` } };
    }
    if (entrega === "entrega" && !oferta.aceita_entrega) {
      return { data: null, error: { message: "Este produtor não faz entrega, só retirada" } };
    }

    const precoUnit = precoAtual(oferta, agoraMs);
    oferta.quantidade_disponivel = arredondar2(Number(oferta.quantidade_disponivel) - qtd);
    const reserva: Reserva = {
      id: gerarUuid(),
      oferta_id: oferta.id,
      cliente_id: uid,
      cliente_nome: nome,
      cliente_telefone: telefone,
      quantidade: qtd,
      preco_unitario: precoUnit,
      total: arredondar2(precoUnit * qtd),
      entrega,
      endereco_entrega: entrega === "entrega" ? endereco : null,
      status: "pendente",
      codigo_retirada: gerarCodigoRetirada(),
      criada_em: agoraIso,
      paga_em: null,
    };
    db.reservas.push(reserva);
    salvarBanco(db);
    notificarRealtime("ofertas", "UPDATE", oferta as unknown as Record<string, unknown>);
    notificarRealtime("reservas", "INSERT", reserva as unknown as Record<string, unknown>);
    return { data: reserva, error: null };
  }

  if (fn === "confirmar_pagamento") {
    const res = db.reservas.find((r) => r.id === params.p_reserva_id && r.cliente_id === uid && r.status === "pendente");
    if (!res) return { data: null, error: { message: "Reserva não encontrada ou já paga" } };
    res.status = "paga";
    res.paga_em = agoraIso;
    salvarBanco(db);
    notificarRealtime("reservas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: res, error: null };
  }

  if (fn === "cancelar_reserva") {
    const res = db.reservas.find((r) => r.id === params.p_reserva_id && (r.status === "pendente" || r.status === "paga"));
    if (!res) return { data: null, error: { message: "Não foi possível cancelar esta reserva" } };
    const oferta = db.ofertas.find((o) => o.id === res.oferta_id);
    const prod = oferta ? db.produtores.find((p) => p.id === oferta.produtor_id) : null;
    if (res.cliente_id !== uid && prod?.user_id !== uid) {
      return { data: null, error: { message: "Não foi possível cancelar esta reserva" } };
    }
    res.status = "cancelada";
    if (oferta) {
      oferta.quantidade_disponivel = arredondar2(Number(oferta.quantidade_disponivel) + Number(res.quantidade));
      notificarRealtime("ofertas", "UPDATE", oferta as unknown as Record<string, unknown>);
    }
    salvarBanco(db);
    notificarRealtime("reservas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: res, error: null };
  }

  if (fn === "confirmar_retirada") {
    const codigo = String(params.p_codigo ?? "").trim().toUpperCase();
    const res = db.reservas.find(
      (r) =>
        r.id === params.p_reserva_id &&
        (r.status === "pendente" || r.status === "paga") &&
        r.codigo_retirada.toUpperCase() === codigo,
    );
    if (!res) return { data: null, error: { message: "Código incorreto ou reserva inválida" } };
    const oferta = db.ofertas.find((o) => o.id === res.oferta_id);
    const prod = oferta ? db.produtores.find((p) => p.id === oferta.produtor_id) : null;
    if (prod?.user_id !== uid) {
      return { data: null, error: { message: "Código incorreto ou reserva inválida" } };
    }
    res.status = "retirada";
    salvarBanco(db);
    notificarRealtime("reservas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: res, error: null };
  }

  if (fn === "reservar_agendado") {
    const ag = db.agendamentos.find((a) => a.id === params.p_agendamento_id);
    if (!ag) return { data: null, error: { message: "Esse peixe não está mais na lista" } };
    if (ag.status !== "aberto") return { data: null, error: { message: "As reservas para esse peixe já fecharam" } };
    if (ag.dia_coleta < diaBelemMais(0)) return { data: null, error: { message: "O dia da coleta já passou" } };

    const especie = db.especies.find((e) => e.id === ag.especie_id);
    if (especie?.em_defeso) {
      return { data: null, error: { message: "Essa espécie está no defeso. A reserva fica bloqueada." } };
    }

    const qtd = arredondar2(Number(params.p_quantidade_kg ?? 0));
    if (!(qtd > 0)) return { data: null, error: { message: "Informe quantos quilos quer reservar" } };

    const disponivel = arredondar2(Number(ag.quantidade_prevista_kg) - Number(ag.quantidade_reservada_kg));
    if (disponivel <= 0) return { data: null, error: { message: "Esse peixe já foi todo reservado" } };
    if (qtd > disponivel) {
      return {
        data: null,
        error: { message: `Só restam ${String(disponivel).replace(".", ",")} kg para reservar` },
      };
    }

    const nome = String(params.p_nome ?? "").trim();
    const telefone = String(params.p_telefone ?? "").trim();
    if (nome.replace(/[^A-Za-zÀ-ÿ]/g, "").length < 2) return { data: null, error: { message: "Informe seu nome" } };
    if (telefone.replace(/\D/g, "").length < 10) return { data: null, error: { message: "Informe seu telefone com DDD" } };

    const forma: FormaEntrega = (params.p_entrega as FormaEntrega) ?? "retirada";
    let taxaEntrega = 0;
    let rotaId: string | null = null;
    let endereco: string | null = null;

    if (forma === "entrega") {
      if (!ag.aceita_entrega) {
        return { data: null, error: { message: "Esse pescador não faz entrega. Escolha retirar." } };
      }
      const rota = ag.rota_id ? db.rotas.find((r) => r.id === ag.rota_id && r.ativa) : null;
      if (!rota) {
        return { data: null, error: { message: "A entrega não está funcionando agora. Escolha retirar." } };
      }
      const end = String(params.p_endereco ?? "").trim();
      if (!end) return { data: null, error: { message: "Informe o endereço da entrega" } };
      taxaEntrega = Number(rota.taxa_entrega);
      rotaId = rota.id;
      endereco = end;
    }

    const valores = valoresEstimados({ quantidadeKg: qtd, precoKg: ag.preco_kg, taxaEntrega });
    const id = gerarUuid();
    const nova: ReservaAgendada = {
      id,
      agendamento_id: ag.id,
      cliente_id: uid,
      cliente_nome: nome,
      cliente_telefone: telefone,
      quantidade_kg: qtd,
      preco_kg: ag.preco_kg,
      taxa_pct: 0.1,
      entrega: forma,
      endereco_entrega: endereco,
      rota_id: rotaId,
      taxa_entrega: taxaEntrega,
      total_estimado: valores.total,
      peso_real_kg: null,
      valor_produto: null,
      valor_taxa: null,
      total: null,
      status: "reservada",
      codigo_retirada: gerarCodigoRetirada(),
      criada_em: agoraIso,
      conferida_em: null,
      paga_em: null,
    };

    db.reservas_agendadas.push(nova);
    ag.quantidade_reservada_kg = arredondar2(Number(ag.quantidade_reservada_kg) + qtd);
    salvarBanco(db);
    notificarRealtime("agendamentos", "UPDATE", ag as unknown as Record<string, unknown>);
    notificarRealtime("reservas_agendadas", "INSERT", nova as unknown as Record<string, unknown>);
    return { data: id, error: null };
  }

  if (fn === "demo_conferir_lote") {
    const res = db.reservas_agendadas.find((r) => r.id === params.p_reserva_id && r.cliente_id === uid);
    if (!res) return { data: null, error: { message: "Reserva não encontrada" } };
    if (res.status === "cancelada") return { data: null, error: { message: "Essa reserva foi cancelada" } };
    if (res.status !== "reservada") return { data: null, error: { message: "Esse lote já foi conferido" } };

    const peso = arredondar2(Number(res.quantidade_kg) * 0.95);
    const produto = arredondar2(peso * Number(res.preco_kg));
    const taxa = arredondar2(produto * Number(res.taxa_pct));
    res.peso_real_kg = peso;
    res.valor_produto = produto;
    res.valor_taxa = taxa;
    res.total = arredondar2(produto + taxa + Number(res.taxa_entrega));
    res.status = "conferida";
    res.conferida_em = agoraIso;
    salvarBanco(db);
    notificarRealtime("reservas_agendadas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: null, error: null };
  }

  if (fn === "confirmar_pagamento_agendado") {
    const res = db.reservas_agendadas.find((r) => r.id === params.p_reserva_id && r.cliente_id === uid);
    if (!res) return { data: null, error: { message: "Reserva não encontrada" } };
    if (res.status === "paga" || res.status === "retirada") {
      return { data: null, error: { message: "Essa reserva já está paga" } };
    }
    if (res.status === "cancelada") return { data: null, error: { message: "Essa reserva foi cancelada" } };
    if (res.status !== "conferida") {
      return { data: null, error: { message: "O pagamento só abre depois que o lote é conferido." } };
    }
    res.status = "paga";
    res.paga_em = agoraIso;
    salvarBanco(db);
    notificarRealtime("reservas_agendadas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: null, error: null };
  }

  if (fn === "cancelar_reserva_agendada") {
    const res = db.reservas_agendadas.find((r) => r.id === params.p_reserva_id && r.cliente_id === uid);
    if (!res) return { data: null, error: { message: "Reserva não encontrada" } };
    if (res.status !== "reservada" && res.status !== "conferida") {
      return { data: null, error: { message: "Essa reserva não pode mais ser cancelada" } };
    }
    res.status = "cancelada";
    const ag = db.agendamentos.find((a) => a.id === res.agendamento_id);
    if (ag) {
      ag.quantidade_reservada_kg = Math.max(0, arredondar2(Number(ag.quantidade_reservada_kg) - Number(res.quantidade_kg)));
      notificarRealtime("agendamentos", "UPDATE", ag as unknown as Record<string, unknown>);
    }
    salvarBanco(db);
    notificarRealtime("reservas_agendadas", "UPDATE", res as unknown as Record<string, unknown>);
    return { data: null, error: null };
  }

  return { data: null, error: { message: `Função ${fn} não disponível no modo demonstração` } };
}

export function criarClienteDemo() {
  registrarSyncEntreAbas();

  return {
    from(tabela: NomeTabela) {
      return new DemoQueryBuilder(tabela);
    },

    rpc(fn: string, params?: Record<string, unknown>) {
      return Promise.resolve().then(() => executarRpc(fn, params));
    },

    auth: {
      async getSession() {
        const uid = lerUserId();
        return {
          data: { session: uid ? { user: { id: uid } } : null },
          error: null,
        };
      },
      async signInAnonymously() {
        const uid = lerUserId() ?? gerarUuid();
        gravarUserId(uid);
        return {
          data: { user: { id: uid }, session: { user: { id: uid } } },
          error: null,
        };
      },
    },

    storage: {
      from(_bucket: string) {
        return {
          async upload(caminho: string, arquivo: Blob) {
            const dataUrl = await blobParaDataUrl(arquivo);
            salvarFoto(caminho, dataUrl);
            return { data: { path: caminho }, error: null };
          },
          getPublicUrl(caminho: string) {
            return { data: { publicUrl: obterFoto(caminho) } };
          },
        };
      },
    },

    channel(_nome: string) {
      const registrados: OuvinteRealtime[] = [];
      const canal = {
        on(
          _tipo: string,
          filtro: { event?: string; schema?: string; table?: string; filter?: string },
          callback: (payload: unknown) => void,
        ) {
          registrados.push({
            canal,
            table: filtro?.table,
            event: filtro?.event,
            filter: filtro?.filter,
            callback,
          });
          return canal;
        },
        subscribe() {
          for (const r of registrados) ouvintes.add(r);
          return canal;
        },
      };
      return canal;
    },

    removeChannel(canal: object) {
      for (const o of [...ouvintes]) {
        if (o.canal === canal) ouvintes.delete(o);
      }
      return Promise.resolve("ok");
    },
  };
}
