import { supabaseAdmin, FILTRO_TELEFONE_TESTE, PREFIXO_TELEFONE_TESTE } from "./supabase-admin";
import { AGENDADO, AGENDADO_POUCO, PEIXE, PEIXE_2, PRODUTOR_TESTE, gravarDado } from "./dados-de-teste";

const HORA = 3600_000;

/** "AAAA-MM-DD" de hoje + N dias, pelo relógio de Belém (como o app). */
function diaEmBelem(mais: number) {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Belem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [a, m, d] = hoje.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + mais)).toISOString().slice(0, 10);
}

/**
 * Cria um pescador e os dados próprios dos testes (só peixe inteiro),
 * para não depender do horário em que o seed foi carregado:
 *  - Fecha o Dia: duas sobras de peixe com prazo longo;
 *  - Peixe agendado para amanhã: um com bastante peixe (todos reservam nele,
 *    coleta às 4h para ser o primeiro da vitrine) e um com só 2,5 kg.
 * Espécies e rota de entrega vêm do seed (os testes não criam nem mudam).
 */
export default async function preparar() {
  const sb = supabaseAdmin();
  await sb.from("produtores").delete().like("telefone", FILTRO_TELEFONE_TESTE);

  const { data: produtor, error } = await sb
    .from("produtores")
    .insert({
      nome: PRODUTOR_TESTE,
      telefone: `${PREFIXO_TELEFONE_TESTE}0000`,
      tipo: "pescador",
      comunidade: "Ver-o-Peso",
      lat: -1.4525,
      lng: -48.5035,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Não consegui criar o produtor de teste: ${error.message}. O Supabase local está rodando?`);

  const agora = Date.now();
  const { error: erroOfertas } = await sb.from("ofertas").insert([
    {
      produtor_id: produtor.id,
      produto: PEIXE,
      categoria: "peixe",
      unidade: "kg",
      quantidade: 500,
      quantidade_disponivel: 500,
      preco_inicial: 30,
      preco_minimo: 18,
      origem: "rio Guamá",
      colhido_em: new Date(agora - 2 * HORA).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: false,
      criada_em: new Date(agora - HORA).toISOString(),
      expira_em: new Date(agora + 5 * HORA).toISOString(),
    },
    {
      produtor_id: produtor.id,
      produto: PEIXE_2,
      categoria: "peixe",
      unidade: "kg",
      quantidade: 500,
      quantidade_disponivel: 500,
      preco_inicial: 16,
      preco_minimo: 10,
      origem: "baía do Guajará",
      colhido_em: new Date(agora - HORA).toISOString(),
      ponto_retirada: "Pedra do Peixe, Ver-o-Peso",
      aceita_entrega: true,
      criada_em: new Date(agora - HORA).toISOString(),
      expira_em: new Date(agora + 6 * HORA).toISOString(),
    },
  ]);
  if (erroOfertas) throw new Error(`Não consegui criar as ofertas de teste: ${erroOfertas.message}`);

  // Espécies à venda (fora do defeso) e a rota de entrega: vêm do seed
  const { data: especies } = await sb.from("especies").select("id, nome").eq("em_defeso", false).order("ordem");
  if (!especies?.length) throw new Error("Nenhuma espécie à venda no banco local. Rode o seed (supabase/seed.sql).");
  const { data: rota } = await sb.from("rotas").select("id, taxa_entrega").eq("ativa", true).order("nome").limit(1).maybeSingle();
  if (!rota) throw new Error("Nenhuma rota de entrega ativa no banco local. Rode o seed (supabase/seed.sql).");
  const principal = especies[0];
  const outra = especies[especies.length - 1];

  const amanha = diaEmBelem(1);
  const { data: agendados, error: erroAgendados } = await sb
    .from("agendamentos")
    .insert([
      {
        produtor_id: produtor.id,
        especie_id: principal.id,
        dia_coleta: amanha,
        coleta_inicio: AGENDADO.inicio,
        coleta_fim: AGENDADO.fim,
        quantidade_prevista_kg: AGENDADO.previstoKg,
        preco_kg: AGENDADO.precoKg,
        origem: AGENDADO.origem,
        aceita_entrega: true,
        rota_id: rota.id,
      },
      {
        produtor_id: produtor.id,
        especie_id: outra.id,
        dia_coleta: amanha,
        coleta_inicio: AGENDADO_POUCO.inicio,
        coleta_fim: AGENDADO_POUCO.fim,
        quantidade_prevista_kg: AGENDADO_POUCO.previstoKg,
        preco_kg: AGENDADO_POUCO.precoKg,
        origem: AGENDADO_POUCO.origem,
        aceita_entrega: false,
      },
    ])
    .select("id, quantidade_prevista_kg");
  if (erroAgendados || agendados?.length !== 2) throw new Error(`Não consegui criar o peixe agendado de teste: ${erroAgendados?.message}`);
  const principalId = agendados.find((a) => Number(a.quantidade_prevista_kg) === AGENDADO.previstoKg)!.id;
  const poucoId = agendados.find((a) => a.id !== principalId)!.id;

  gravarDado("PRODUTOR_ID", produtor.id);
  gravarDado("AGENDADO_ID", principalId);
  gravarDado("AGENDADO_POUCO_ID", poucoId);
  gravarDado("ESPECIE_ID", principal.id);
  gravarDado("ESPECIE_NOME", principal.nome);
  gravarDado("OUTRA_ESPECIE_ID", outra.id);
  gravarDado("OUTRA_ESPECIE_NOME", outra.nome);
  gravarDado("TOTAL_ESPECIES", especies.length);
  gravarDado("TAXA_ENTREGA", Number(rota.taxa_entrega));
}
