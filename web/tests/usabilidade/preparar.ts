import { supabaseAdmin, PREFIXO_TELEFONE_TESTE } from "./supabase-admin";

const HORA = 3600_000;

/**
 * Cria um produtor e ofertas próprias dos testes, com prazo longo,
 * para não depender do horário em que o seed foi carregado.
 */
export default async function preparar() {
  const sb = supabaseAdmin();
  await sb.from("produtores").delete().like("telefone", `${PREFIXO_TELEFONE_TESTE}%`);

  const { data: produtor, error } = await sb
    .from("produtores")
    .insert({
      nome: "Seu Teste",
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
      produto: "Tambaqui de teste",
      categoria: "peixe",
      unidade: "kg",
      quantidade: 500,
      quantidade_disponivel: 500,
      preco_inicial: 30,
      preco_minimo: 18,
      origem: "rio Guamá",
      colhido_em: new Date(agora - 2 * HORA).toISOString(),
      ponto_retirada: "Ver-o-Peso, banca 7",
      aceita_entrega: false,
      criada_em: new Date(agora - HORA).toISOString(),
      expira_em: new Date(agora + 5 * HORA).toISOString(),
    },
    {
      produtor_id: produtor.id,
      produto: "Açaí de teste",
      categoria: "acai",
      unidade: "litro",
      quantidade: 500,
      quantidade_disponivel: 500,
      preco_inicial: 16,
      preco_minimo: 10,
      origem: "Ilha do Combu",
      colhido_em: new Date(agora - HORA).toISOString(),
      ponto_retirada: "Porto da Palha",
      aceita_entrega: true,
      criada_em: new Date(agora - HORA).toISOString(),
      expira_em: new Date(agora + 6 * HORA).toISOString(),
    },
  ]);
  if (erroOfertas) throw new Error(`Não consegui criar as ofertas de teste: ${erroOfertas.message}`);
  process.env.CIRFRA_TESTE_PRODUTOR_ID = produtor.id;
}
