"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { criarClienteDemo } from "./supabaseDemo";

let cliente: SupabaseClient | null = null;

/** Verdadeiro quando as variáveis do Supabase não estão configuradas (roda em memória + localStorage). */
export function modoDemonstracao(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  return !url || !chave;
}

/** Cliente Supabase do navegador (singleton). Sem credenciais, usa o cliente de demonstração local. */
export function supabase(): SupabaseClient {
  if (!cliente) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (!url || !chave) {
      cliente = criarClienteDemo() as unknown as SupabaseClient;
    } else {
      cliente = createClient(url, chave);
    }
  }
  return cliente;
}

/**
 * Garante uma sessão. No protótipo usamos login anônimo: o usuário
 * entra direto, sem senha. Depois dá para converter em conta com telefone.
 */
export async function garantirSessao(): Promise<string> {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: novo, error } = await sb.auth.signInAnonymously();
  if (error || !novo.user) throw new Error(error?.message ?? "Não foi possível entrar");
  return novo.user.id;
}

/** Extrai uma mensagem legível de um erro do Supabase/Postgres. */
export function mensagemErro(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: string }).message);
  return "Algo deu errado. Tente de novo.";
}

/**
 * Internet fraca (comum no rio e nas ilhas) não pode deixar a tela presa em "Aguarde…".
 * Se não houver resposta a tempo, devolve um erro com o que fazer.
 */
export function comTempoLimite<T>(
  pedido: PromiseLike<T>,
  mensagem = "A internet está lenta e não deu para terminar. Tente de novo.",
  ms = 20_000,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    Promise.resolve(pedido).finally(() => clearTimeout(timer)),
    new Promise<never>((_, rejeitar) => {
      timer = setTimeout(() => rejeitar(new Error(mensagem)), ms);
    }),
  ]);
}
