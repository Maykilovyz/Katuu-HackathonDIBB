import { supabaseAdmin, PREFIXO_TELEFONE_TESTE } from "./supabase-admin";

/** Apaga produtores de teste (ofertas, pedidos e avaliações saem junto, em cascata). */
export default async function limpar() {
  await supabaseAdmin().from("produtores").delete().like("telefone", `${PREFIXO_TELEFONE_TESTE}%`);
}
