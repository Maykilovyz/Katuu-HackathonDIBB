import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

/** Lê o .env.local do Next (o Playwright não carrega sozinho). */
function lerEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  try {
    for (const linha of readFileSync(join(__dirname, "../../.env.local"), "utf8").split("\n")) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2];
    }
  } catch {
    // sem .env.local: usa só as variáveis do ambiente
  }
  return { ...env, ...(process.env as Record<string, string>) };
}

/** Cliente com a chave secreta: só para preparar e limpar dados de teste. */
export function supabaseAdmin() {
  const env = lerEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY em web/.env.local");
  return createClient(url, chave, { auth: { persistSession: false } });
}

/** Todos os produtores criados pelos testes usam telefones nessa faixa: +55 91 9999 + 4 números. */
export const PREFIXO_TELEFONE_TESTE = "+55919999";

/**
 * Filtro (LIKE) que pega SÓ os telefones dos testes: o prefixo + exatamente 4 números.
 * Um celular de verdade como +55 91 99999-0001 tem 5 números depois do prefixo e não entra.
 */
export const FILTRO_TELEFONE_TESTE = `${PREFIXO_TELEFONE_TESTE}____`;
