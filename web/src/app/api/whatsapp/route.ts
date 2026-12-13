import { createHmac, timingSafeEqual } from "node:crypto";
import { primeiroNome } from "@/lib/nomes";
import { createClient } from "@supabase/supabase-js";
import { interpretarMensagem } from "@/lib/whatsapp";

/**
 * Webhook do bot de WhatsApp (Twilio), canal do Fecha o Dia.
 * O pescador manda "pescada 10 kg 18 2h" (+ foto opcional) e o peixe
 * entra na hora no app. Só peixe inteiro: o resto recebe uma resposta educada.
 *
 * Teste local sem Twilio:
 *   curl -X POST localhost:3000/api/whatsapp \
 *     --data-urlencode "From=whatsapp:+5591900000001" --data-urlencode "Body=pescada 10 kg 18 2h"
 */

const AJUDA =
  "Para anunciar peixe inteiro, mande assim:\n*peixe quantidade preço até hora*\n\nEx: _pescada 10 kg 18 2h_ ou _tambaqui 10kg 15 reais até 18h_\n\nSó peixe inteiro, fresco e no gelo (sem posta ou filé). Pode mandar com foto! O preço vai baixando sozinho até 60% no fim do prazo.";

function twiml(mensagem: string) {
  const seguro = mensagem.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response><Message>${seguro}</Message></Response>`, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

/** Valida a assinatura do Twilio quando TWILIO_AUTH_TOKEN está configurado. */
function assinaturaValida(req: Request, params: URLSearchParams): boolean {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return true; // protótipo/local: sem validação
  const assinatura = req.headers.get("x-twilio-signature") ?? "";
  const url = process.env.TWILIO_WEBHOOK_URL ?? req.url;
  const dados = [...params.keys()].sort().reduce((s, k) => s + k + params.get(k), url);
  const esperado = createHmac("sha1", token).update(dados).digest("base64");
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

const hora = (d: Date) =>
  d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Belem" });

export async function POST(req: Request) {
  const params = new URLSearchParams(await req.text());
  if (!assinaturaValida(req, params)) return new Response("assinatura inválida", { status: 403 });

  const telefone = (params.get("From") ?? "").replace(/^whatsapp:/, "");
  const corpo = (params.get("Body") ?? "").trim();
  const fotoUrl = Number(params.get("NumMedia") ?? 0) > 0 ? params.get("MediaUrl0") : null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) return twiml("Bot fora do ar (configuração). Tente mais tarde.");
  const sb = createClient(url, chave, { auth: { persistSession: false } });

  const { data: produtor } = await sb.from("produtores").select("id, nome").eq("telefone", telefone).maybeSingle();
  if (!produtor) {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    const onde = site ? `em ${site}/produtor` : "no app Katuu, na aba \"Produtor\"";
    return twiml(`Olá! Este número ainda não está cadastrado. Faça seu cadastro ${onde} usando este WhatsApp.`);
  }

  if (!corpo || /^(oi|ol[aá]|ajuda|menu|\?)$/i.test(corpo)) {
    return twiml(`Olá, ${primeiroNome(produtor.nome)}! ${AJUDA}`);
  }

  // "encerrar": tira do ar todas as ofertas ativas
  if (/^(encerrar|acabou|vendi tudo)$/i.test(corpo)) {
    const { count } = await sb
      .from("ofertas")
      .update({ expira_em: new Date(Date.now() + 1000).toISOString() }, { count: "exact" })
      .eq("produtor_id", produtor.id)
      .gt("expira_em", new Date().toISOString());
    return twiml(count ? `Pronto! ${count} oferta(s) encerrada(s).` : "Você não tinha ofertas no ar.");
  }

  const r = interpretarMensagem(corpo);
  // Não é peixe inteiro: só a resposta curta. Faltou algo: o erro e a ajuda.
  if ("erro" in r) return twiml(r.soPeixe ? r.erro : `${r.erro}\n\n${AJUDA}`);

  // Herda origem/ponto da última oferta do produtor (ele costuma repetir)
  const { data: ultima } = await sb
    .from("ofertas")
    .select("origem, ponto_retirada, aceita_entrega")
    .eq("produtor_id", produtor.id)
    .order("criada_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  const precoMinimo = Math.round(r.preco * 0.6 * 100) / 100;
  const { data: oferta, error } = await sb
    .from("ofertas")
    .insert({
      produtor_id: produtor.id,
      produto: r.produto,
      categoria: r.categoria,
      foto_url: fotoUrl,
      unidade: r.unidade,
      quantidade: r.quantidade,
      quantidade_disponivel: r.quantidade,
      preco_inicial: r.preco,
      preco_minimo: precoMinimo,
      colhido_em: new Date().toISOString(),
      origem: ultima?.origem ?? null,
      ponto_retirada: ultima?.ponto_retirada ?? null,
      aceita_entrega: ultima?.aceita_entrega ?? false,
      expira_em: r.expiraEm.toISOString(),
    })
    .select("id")
    .single();

  if (error || !oferta) return twiml("Não consegui publicar agora. Tente de novo em instantes.");

  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return twiml(
    `✅ Publicado no Fecha o Dia: *${r.produto}*, ${r.quantidade} ${r.unidade}\n` +
      `Preço: ${brl(r.preco)} baixando até ${brl(precoMinimo)}\n` +
      `No ar até ${hora(r.expiraEm)}.\n\nAcompanhe os pedidos no app. Mande *encerrar* se acabar antes.`,
  );
}
