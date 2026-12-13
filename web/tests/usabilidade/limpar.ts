import { supabaseAdmin, FILTRO_TELEFONE_TESTE } from "./supabase-admin";

/**
 * Apaga os produtores de teste. Saem junto, em cascata: ofertas do Fecha o Dia
 * e seus pedidos, avaliações, peixe agendado e as reservas agendadas.
 * Espécies e rotas são do seed e ficam como estavam.
 */
export default async function limpar() {
  await supabaseAdmin().from("produtores").delete().like("telefone", FILTRO_TELEFONE_TESTE);
}
