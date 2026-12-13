"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase, garantirSessao, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { formatarDistancia, formatarHora, formatarQtd, formatarReais, haQuantoTempo, porUnidade, precoAtual, precoBaixou, unidadeQtd } from "@/lib/preco";
import { distanciaKm } from "@/lib/geo";
import { useLocalizacao } from "@/hooks/useLocalizacao";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { Contador } from "@/components/Contador";
import { Icone } from "@/components/Icone";
import { lerLocal, gravarLocal } from "@/lib/local";
import type { FormaEntrega, Oferta, Produtor } from "@/lib/tipos";

type OfertaDetalhe = Oferta & { produtores: Produtor };

export function DetalheOferta() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const agora = useAgora();
  const [oferta, setOferta] = useState<OfertaDetalhe | null>(null);
  const [naoEncontrada, setNaoEncontrada] = useState(false);

  const [qtd, setQtd] = useState(1);
  // O formulário só aparece depois da oferta carregar no navegador,
  // então ler o localStorage no estado inicial não causa divergência.
  const [nome, setNome] = useState(() => lerLocal("cliente_nome"));
  const [entrega, setEntrega] = useState<FormaEntrega>("retirada");
  const [endereco, setEndereco] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroNome, setErroNome] = useState<string | null>(null);
  const campoNome = useRef<HTMLInputElement>(null);
  // Páginas visitadas ficam escondidas no DOM (Activity do Next): com id fixo, o botão
  // Comprar de uma oferta poderia enviar o formulário escondido de outra
  const uid = useId();

  // A página fica escondida (não desmonta) ao ir para o pedido: ao voltar,
  // o botão não pode continuar em "Aguarde…" nem mostrar o erro antigo
  useLayoutEffect(
    () => () => {
      setEnviando(false);
      setErro(null);
    },
    [],
  );
  const loc = useLocalizacao();

  useEffect(() => {
    const sb = supabase();
    const carregar = () =>
      sb
        .from("ofertas")
        .select("*, produtores(*)")
        .eq("id", id)
        .maybeSingle()
        .then(({ data }) => {
          if (!data) setNaoEncontrada(true);
          else setOferta(data as OfertaDetalhe);
        });
    carregar();
    const canal = sb
      .channel(`oferta-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "ofertas", filter: `id=eq.${id}` }, carregar)
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [id]);

  if (naoEncontrada) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold">Esta oferta não existe mais.</p>
          <Link href="/" className="botao-primario mt-4 min-h-14">Ver o que tem hoje</Link>
        </div>
      </main>
    );
  }
  if (!oferta) return <div className="cartao m-4 h-72 animate-pulse" />;

  const p = oferta.produtores;
  const preco = agora ? precoAtual(oferta, agora) : Number(oferta.preco_inicial);
  const encerrada = agora !== null && new Date(oferta.expira_em).getTime() <= agora;
  const esgotada = Number(oferta.quantidade_disponivel) <= 0;
  const max = Number(oferta.quantidade_disponivel);
  const passo = oferta.unidade === "kg" || oferta.unidade === "litro" ? 0.5 : 1;
  const pescado = oferta.categoria === "peixe" || oferta.categoria === "camarao";

  async function comprar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    // Botão nunca fica travado: se falta algo, diz o quê e leva até o campo
    if (!nome.trim()) {
      setErroNome("Escreva seu nome para quem vende saber de quem é o pedido.");
      campoNome.current?.focus();
      campoNome.current?.scrollIntoView({ block: "center" });
      return;
    }
    if (!(qtd > 0) || qtd > max) {
      setErro(`Escolha uma quantidade entre ${formatarQtd(passo)} e ${formatarQtd(max)} ${unidadeQtd(oferta!.unidade, max)}.`);
      return;
    }
    if (entrega === "entrega" && !endereco.trim()) {
      setErro("Escreva o endereço para a entrega.");
      return;
    }
    setEnviando(true);
    try {
      gravarLocal("cliente_nome", nome.trim());
      // Compra não pode repetir sem querer: se a internet travar, manda conferir antes
      const { data, error } = await comTempoLimite(
        garantirSessao().then(() => supabase().rpc("reservar", {
        p_oferta_id: oferta!.id,
        p_quantidade: qtd,
        p_nome: nome.trim(),
        p_entrega: entrega,
        p_endereco: entrega === "entrega" ? endereco : null,
        })),
        "A internet está lenta. Veja em Meus pedidos se a compra entrou antes de tentar de novo.",
      );
      if (error) throw error;
      router.push(`/reserva/${data.id}`);
    } catch (e) {
      setErro(mensagemErro(e));
      setEnviando(false);
    }
  }

  const precoMudou = precoBaixou(oferta.preco_inicial, preco);
  const distancia = loc?.real ? formatarDistancia(distanciaKm(loc, p)) : null;
  const detalhes = [
    distancia && `a ${distancia}`,
    oferta.colhido_em && agora && `${pescado ? "Pescado" : "Colhido"} ${haQuantoTempo(oferta.colhido_em, agora)}`,
    oferta.origem,
  ].filter(Boolean);

  return (
    <main className="px-4 pb-36 pt-4">
      <div className="relative">
        <FotoOferta url={oferta.foto_url} categoria={oferta.categoria} alt={oferta.produto} mostrarSelo tamanhoIcone={64} className="h-44 w-full rounded-[1.75rem]" />
        <Link href="/" aria-label="Voltar" className="absolute left-3 top-3 grid size-12 place-items-center rounded-full bg-superficie shadow-cartao">
          <Icone nome="voltar" tamanho={22} />
        </Link>
        <span className="absolute right-3 top-3"><Contador expiraEm={oferta.expira_em} agora={agora} /></span>
      </div>

      <h1 className="mt-4 text-[1.9rem] font-extrabold leading-tight">{oferta.produto}</h1>
      <Link href={`/produtor/${p.id}`} className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-azul">
        {[p.nome, p.comunidade].filter(Boolean).join(" · ")} <Icone nome="seta" tamanho={16} />
      </Link>
      {detalhes.length > 0 && <p className="text-base text-suave">{detalhes.join(" · ")}</p>}

      {/* Preço no formato das lojas ("de … por …") e a regra do preço em uma frase */}
      <section className="degrade-forte relative mt-4 overflow-hidden rounded-3xl p-5">
        <div className="relative">
          {precoMudou && (
            <p className="text-base font-semibold">
              de <s>{formatarReais(oferta.preco_inicial)}</s> por
            </p>
          )}
          <p className="font-titulo text-[2.4rem] font-extrabold leading-none tabular-nums">
            {formatarReais(preco)} <span className="font-sans text-lg font-bold">{porUnidade(oferta.unidade)}</span>
          </p>
          {!encerrada && !esgotada && (
            <p className="mt-3 text-base font-semibold">
              O preço continua baixando até {formatarReais(oferta.preco_minimo)} às {formatarHora(oferta.expira_em)}, mas pode acabar antes.
            </p>
          )}
          <p className="mt-1 text-base">Tem {formatarQtd(oferta.quantidade_disponivel)} {unidadeQtd(oferta.unidade, oferta.quantidade_disponivel)}.</p>
        </div>
      </section>

      <div className="cartao mt-3 flex items-start gap-3 p-4">
        <span className="mt-0.5 text-azul"><Icone nome="local" tamanho={22} /></span>
        <div className="text-base">
          <p className="font-bold">Onde buscar</p>
          <p className="text-suave">{oferta.ponto_retirada ?? "Combinar com quem vende"}</p>
        </div>
      </div>

      {encerrada || esgotada ? (
        <div className="cartao my-6 p-6 text-center">
          <p className="text-lg font-bold">{esgotada ? "Acabou!" : "Esta oferta já terminou."}</p>
          <Link href="/" className="botao-secundario mt-4 min-h-14">Ver outras ofertas</Link>
        </div>
      ) : (
        <form id={`${uid}-compra`} onSubmit={comprar} noValidate className="cartao mt-3 flex flex-col gap-5 p-5">
          <div>
            <label htmlFor={`${uid}-nome`} className="text-lg font-bold">Seu nome</label>
            <input
              ref={campoNome}
              id={`${uid}-nome`}
              autoComplete="name"
              value={nome}
              aria-invalid={!!erroNome}
              aria-describedby={erroNome ? `${uid}-erro-nome` : undefined}
              onChange={(e) => {
                setNome(e.target.value);
                setErroNome(null);
              }}
              className={`campo mt-2 h-14 text-lg ${erroNome ? "border-miriti-escuro" : ""}`}
            />
            {erroNome && <p id={`${uid}-erro-nome`} className="mt-2 text-base font-semibold text-miriti-escuro">{erroNome}</p>}
          </div>

          {oferta.aceita_entrega && (
            <fieldset>
              <legend className="text-lg font-bold">Buscar ou receber em casa?</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["retirada", "entrega"] as const).map((f) => (
                  <label key={f} className={`flex h-14 cursor-pointer items-center justify-center rounded-2xl text-base font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${entrega === f ? "bg-marinho text-branco" : "bg-fundo text-tinta"}`}>
                    <input type="radio" name={`${uid}-entrega`} value={f} checked={entrega === f} onChange={() => setEntrega(f)} className="sr-only" />
                    {f === "retirada" ? "Vou buscar" : "Receber em casa"}
                  </label>
                ))}
              </div>
              {entrega === "entrega" && (
                <>
                  <label htmlFor={`${uid}-endereco`} className="mt-4 block text-base font-bold">Seu endereço</label>
                  <input id={`${uid}-endereco`} value={endereco} onChange={(e) => { setEndereco(e.target.value); setErro(null); }} className="campo mt-2 h-14 text-lg" />
                  <p className="mt-2 text-base text-suave">O valor da entrega você combina com quem vende.</p>
                </>
              )}
            </fieldset>
          )}

          {erro && <p role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">{erro}</p>}
        </form>
      )}

      {/* Barra fixa: quantidade e Comprar sempre à vista, sem precisar rolar */}
      {!encerrada && !esgotada && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-superficie px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-flutuante">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div role="group" aria-label="Quantidade" className="flex items-center gap-1 rounded-2xl bg-fundo p-1">
              <button type="button" aria-label="Menos" onClick={() => setQtd((q) => Math.max(passo, q - passo))} className="grid size-12 place-items-center rounded-xl text-2xl font-bold text-marinho">−</button>
              <label className="flex w-14 flex-col items-center">
                <span className="sr-only">Quantos {unidadeQtd(oferta.unidade, 2)}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={passo}
                  max={max}
                  step={passo}
                  value={qtd}
                  onChange={(e) => setQtd(Number(e.target.value))}
                  className="h-11 w-full rounded-lg bg-transparent text-center font-titulo text-2xl font-extrabold tabular-nums text-tinta [appearance:textfield] focus-visible:outline-2 focus-visible:outline-azul [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span aria-hidden className="-mt-1 text-sm text-suave">{unidadeQtd(oferta.unidade, qtd)}</span>
              </label>
              <button type="button" aria-label="Mais" onClick={() => setQtd((q) => Math.min(max, q + passo))} className="grid size-12 place-items-center rounded-xl text-2xl font-bold text-marinho">+</button>
            </div>
            <button type="submit" form={`${uid}-compra`} disabled={enviando} className="botao-primario min-h-16 flex-1 flex-col gap-0 leading-tight">
              {enviando ? (
                "Aguarde…"
              ) : (
                <>
                  <span className="text-lg">Comprar</span>
                  <span className="text-base font-semibold tabular-nums">{formatarReais(preco * qtd)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
