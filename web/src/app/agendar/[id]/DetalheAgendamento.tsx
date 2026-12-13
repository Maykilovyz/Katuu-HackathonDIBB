"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase, garantirSessao, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { disponivelKg, formatarJanela, pesoEstimadoTexto, rotuloDia, valoresEstimados } from "@/lib/agendamento";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { lerLocal, gravarLocal } from "@/lib/local";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { TextoInteiro } from "@/components/TextoInteiro";
import { SELECT_AGENDAMENTO, ehUuid, hojeEmBelem, nomeCanal, precoKgComprador } from "@/components/agendados";
import type { AgendamentoComDetalhes, FormaEntrega } from "@/lib/tipos";

type Campo = "bairro" | "rua" | "nome" | "telefone";

const validar: Record<Campo, (v: string) => string | null> = {
  bairro: (v) => (v ? null : "Escolha o bairro da entrega."),
  rua: (v) => (v.trim() ? null : "Escreva a rua e o número da casa."),
  nome: (v) => (v.replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 2 ? null : "Escreva seu nome, para o pescador saber de quem é a reserva."),
  telefone: (v) => (v.replace(/\D/g, "").length >= 10 ? null : "Escreva o WhatsApp com DDD. Exemplo: (91) 98888-7777."),
};

export function DetalheAgendamento() {
  const { id } = useParams<{ id: string }>();
  // Páginas visitadas ficam escondidas no DOM (Activity): ids fixos colidiriam entre elas
  const uid = useId();
  const router = useRouter();
  const agora = useAgora();
  const [ag, setAg] = useState<AgendamentoComDetalhes | null>(null);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erroCarga, setErroCarga] = useState(false);

  const [qtdEscolhida, setQtd] = useState<number | null>(null);
  const [entrega, setEntrega] = useState<FormaEntrega>("retirada");
  // O formulário só aparece depois do peixe carregar no navegador,
  // então ler o localStorage no estado inicial não causa divergência.
  // Entrega só nos bairros da rota: bairro escolhido entre os da rota + rua e número
  const [bairroSalvo, setBairro] = useState(() => lerLocal("cliente_bairro"));
  const [rua, setRua] = useState(() => lerLocal("cliente_rua"));
  const [nome, setNome] = useState(() => lerLocal("cliente_nome"));
  const [telefone, setTelefone] = useState(() => lerLocal("cliente_telefone"));
  const [erros, setErros] = useState<Partial<Record<Campo, string | null>>>({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const refBairro = useRef<HTMLInputElement>(null);
  const refRua = useRef<HTMLInputElement>(null);
  const refNome = useRef<HTMLInputElement>(null);
  const refTelefone = useRef<HTMLInputElement>(null);

  const carregar = useCallback(() => {
    if (!ehUuid(id)) return;
    supabase()
      .from("agendamentos")
      .select(SELECT_AGENDAMENTO)
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setErroCarga(true);
        else if (!data) setNaoEncontrado(true);
        else {
          setErroCarga(false);
          setAg(data as AgendamentoComDetalhes);
        }
      });
  }, [id]);

  useEffect(carregar, [carregar]);

  // A página fica escondida (não desmonta) ao ir para o pedido: ao voltar,
  // o botão não pode continuar em "Aguarde…" nem mostrar o erro antigo
  useLayoutEffect(
    () => () => {
      setEnviando(false);
      setErro(null);
    },
    [],
  );

  // Outra pessoa reservou: o "Restam X kg" e o máximo do seletor mudam sozinhos
  useEffect(() => {
    const sb = supabase();
    const canal = sb
      .channel(nomeCanal(`agendamento-${id}`))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "agendamentos", filter: `id=eq.${id}` }, () => carregar())
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [id, carregar]);

  if (naoEncontrado || !ehUuid(id)) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold">Esse peixe não está mais na lista.</p>
          <Link href="/agendar" className="botao-primario mt-4 min-h-14">Ver peixes para reservar</Link>
        </div>
      </main>
    );
  }
  if (erroCarga && !ag) {
    return (
      <main className="p-4">
        <div role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={carregar} className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro">
            Tentar de novo
          </button>
        </div>
      </main>
    );
  }
  if (!ag || agora === null) return <div className="cartao m-4 h-72 animate-pulse" />;

  const especie = ag.especies;
  const dia = rotuloDia(ag.dia_coleta, new Date(agora));
  const janela = formatarJanela(ag.coleta_inicio, ag.coleta_fim);
  const peso = pesoEstimadoTexto(especie);
  const restam = disponivelKg(ag);
  const rota = ag.aceita_entrega && ag.rotas?.ativa ? ag.rotas : null;
  const forma: FormaEntrega = rota ? entrega : "retirada";

  // Padrão: mais ou menos um peixe (nunca menos de 1 kg nem mais do que resta)
  const minimo = Math.min(1, restam);
  const padrao = Math.max(1, Math.ceil(Number(especie.peso_min_kg ?? 1)));
  const qtd = Math.round(Math.min(restam, Math.max(minimo, qtdEscolhida ?? padrao)) * 100) / 100;
  const valores = valoresEstimados({ quantidadeKg: qtd, precoKg: ag.preco_kg, taxaEntrega: forma === "entrega" && rota ? rota.taxa_entrega : 0 });

  const fechado =
    ag.status !== "aberto"
      ? "As reservas para esse peixe já fecharam."
      : especie.em_defeso
        ? "Essa espécie está no defeso. A reserva fica bloqueada."
        : ag.dia_coleta < hojeEmBelem(new Date(agora))
          ? "O dia da coleta já passou."
          : restam <= 0
            ? "Esse peixe já foi todo reservado."
            : null;

  // Bairro lembrado de outra vez só vale se for desta rota
  const bairro = rota && rota.bairros.includes(bairroSalvo) ? bairroSalvo : "";
  const refs: Record<Campo, React.RefObject<HTMLInputElement | null>> = { bairro: refBairro, rua: refRua, nome: refNome, telefone: refTelefone };
  const valorDe: Record<Campo, string> = { bairro, rua, nome, telefone };

  /** Ao sair do campo: só avisa se a pessoa já escreveu algo (vazio é cobrado no Reservar). */
  function aoSair(campo: Campo) {
    if (valorDe[campo].trim()) setErros((e) => ({ ...e, [campo]: validar[campo](valorDe[campo]) }));
  }

  async function reservar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    // Botão nunca fica travado: se falta algo, diz o quê e leva até o campo
    const campos: Campo[] = forma === "entrega" ? ["bairro", "rua", "nome", "telefone"] : ["nome", "telefone"];
    const novos = Object.fromEntries(campos.map((c) => [c, validar[c](valorDe[c])]));
    setErros(novos);
    const primeiro = campos.find((c) => novos[c]);
    if (primeiro) {
      refs[primeiro].current?.focus();
      refs[primeiro].current?.scrollIntoView({ block: "center" });
      return;
    }
    setEnviando(true);
    try {
      gravarLocal("cliente_nome", nome.trim());
      gravarLocal("cliente_telefone", telefone.trim());
      if (forma === "entrega") {
        gravarLocal("cliente_bairro", bairro);
        gravarLocal("cliente_rua", rua.trim());
      }
      // Reserva não pode repetir sem querer: se a internet travar, manda conferir antes
      const { data, error } = await comTempoLimite(
        garantirSessao().then(() =>
          supabase().rpc("reservar_agendado", {
            p_agendamento_id: ag!.id,
            p_quantidade_kg: qtd,
            p_nome: nome.trim(),
            p_telefone: telefone.trim(),
            p_entrega: forma,
            p_endereco: forma === "entrega" ? `${rua.trim()}, ${bairro}` : null,
          }),
        ),
        "A internet está lenta. Veja em Meus pedidos se a reserva entrou antes de tentar de novo.",
      );
      if (error) throw error;
      router.push(`/pedido/${data}`);
    } catch (e) {
      setErro(mensagemErro(e));
      setEnviando(false);
    }
  }

  return (
    <main className={`px-4 pt-4 ${fechado ? "pb-6" : "pb-16"}`}>
      <div className="relative">
        <FotoOferta url={especie.foto_url} categoria="peixe" alt={especie.nome} mostrarSelo tamanhoIcone={64} className="h-40 w-full rounded-[1.75rem]" />
        <Link href="/agendar" className="absolute left-3 top-3 inline-flex min-h-12 items-center gap-1 rounded-full bg-superficie pl-3 pr-4 text-base font-bold text-marinho shadow-cartao">
          <Icone nome="voltar" tamanho={20} /> Voltar
        </Link>
      </div>

      <p className="mt-4 text-base font-bold text-azul">Reserva para {dia}</p>
      <h1 className="text-[1.9rem] font-extrabold leading-tight">{especie.nome}</h1>
      <ul aria-label="Como o peixe vem" className="mt-2 flex flex-wrap gap-2">
        <li className="degrade-forte rounded-full px-3 py-1 text-sm font-bold">in natura</li>
        <li className="rounded-full bg-superficie px-3 py-1 text-sm font-bold text-tinta shadow-cartao">peixe inteiro</li>
        <li className="rounded-full bg-superficie px-3 py-1 text-sm font-bold text-tinta shadow-cartao">no gelo</li>
      </ul>

      <dl className="cartao mt-4 divide-y divide-borda px-4">
        <Linha rotulo="Peso estimado">{peso ? `${peso} cada peixe` : "a confirmar na coleta"}</Linha>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
          <dt className="text-base text-suave">Preço por kg</dt>
          <dd className="font-titulo text-2xl font-extrabold tabular-nums text-tinta">{formatarReais(precoKgComprador(ag.preco_kg))}</dd>
          <dd className="mt-1 w-full text-sm text-suave">
            {formatarReais(ag.preco_kg)} para o pescador + 10% da Katuu
          </dd>
        </div>
        {ag.origem && <Linha rotulo="Origem">{ag.origem}</Linha>}
        <Linha rotulo="Pescador">
          <Link href={`/produtor/${ag.produtores.id}`} className="-my-3 inline-flex min-h-12 items-center gap-1 text-azul underline-offset-4 hover:underline">
            {ag.produtores.nome} <Icone nome="seta" tamanho={16} />
          </Link>
        </Linha>
        <Linha rotulo="Coleta">
          {dia}, {janela}
          <span className="block font-normal text-suave">
            <TextoInteiro>{ag.ponto_retirada}</TextoInteiro>
          </span>
        </Linha>
        <Linha rotulo="Para reservar">{restam > 0 ? `Restam ${formatarQtd(restam)} kg` : "Tudo reservado"}</Linha>
      </dl>

      {fechado ? (
        <div className="cartao my-6 p-6 text-center">
          <p className="text-lg font-bold">{fechado}</p>
          <Link href="/agendar" className="botao-secundario mt-4 min-h-14">Ver outros peixes</Link>
        </div>
      ) : (
        <form id={`${uid}-form`} onSubmit={reservar} noValidate>
          <section aria-labelledby={`${uid}-qtd`} className="cartao mt-3 p-5">
            <h2 id={`${uid}-qtd`} className="text-lg font-extrabold">Quantos quilos?</h2>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                aria-label="Menos 1 kg"
                disabled={qtd <= minimo}
                onClick={() => setQtd(Math.max(minimo, qtd - 1))}
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-fundo text-3xl font-bold text-marinho disabled:opacity-40"
              >
                −
              </button>
              <p aria-live="polite" className="text-center text-tinta">
                <span className="font-titulo text-[2.6rem] font-extrabold leading-none tabular-nums">{formatarQtd(qtd)}</span>{" "}
                <span className="text-xl font-bold">kg</span>
              </p>
              <button
                type="button"
                aria-label="Mais 1 kg"
                disabled={qtd >= restam}
                onClick={() => setQtd(Math.min(restam, qtd + 1))}
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-fundo text-3xl font-bold text-marinho disabled:opacity-40"
              >
                +
              </button>
            </div>
            <p className="mt-3 text-base text-suave">
              {peso && <>Um peixe pesa {peso}. </>}Restam {formatarQtd(restam)} kg.
            </p>
          </section>

          <section className="cartao mt-3 p-5">
            <fieldset>
              <legend className="text-lg font-extrabold">Como receber?</legend>
              <Opcao
                grupo={`${uid}-entrega`}
                marcada={forma === "retirada"}
                onEscolher={() => setEntrega("retirada")}
                titulo={
                  <>
                    Buscar no <TextoInteiro>Ver-o-Peso</TextoInteiro> <span className="whitespace-nowrap">(sem frete)</span>
                  </>
                }
              >
                <TextoInteiro>{ag.ponto_retirada}</TextoInteiro>. {dia[0].toUpperCase() + dia.slice(1)}, {janela}.
              </Opcao>
              {rota && (
                <Opcao
                  grupo={`${uid}-entrega`}
                  marcada={forma === "entrega"}
                  onEscolher={() => setEntrega("entrega")}
                  titulo={
                    <>
                      Receber em casa: <span className="whitespace-nowrap">{rota.nome}</span>
                    </>
                  }
                >
                  Só nestes bairros: {rota.bairros.join(", ")}.
                  <span className="block">Janela de entrega: {rota.janela_entrega}.</span>
                  <span className="block font-bold text-tinta">+ {formatarReais(rota.taxa_entrega)} (valor de teste)</span>
                </Opcao>
              )}
            </fieldset>
            {forma === "entrega" && rota && (
              <div className="mt-4 flex flex-col gap-4">
                <fieldset>
                  <legend className="text-lg font-bold">Bairro</legend>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {rota.bairros.map((b, i) => (
                      <label
                        key={b}
                        className={`flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 px-2 text-center text-base font-bold leading-tight has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul has-[:focus-visible]:ring-offset-2 ${
                          bairro === b ? "border-azul bg-azul text-branco" : "border-borda bg-superficie text-tinta"
                        }`}
                      >
                        <input
                          ref={i === 0 ? refBairro : undefined}
                          type="radio"
                          name={`${uid}-bairro`}
                          value={b}
                          checked={bairro === b}
                          // O foco vai para o 1º bairro: a mensagem é lida junto
                          aria-describedby={erros.bairro ? `${uid}-erro-bairro` : undefined}
                          onChange={() => {
                            setBairro(b);
                            setErros((x) => ({ ...x, bairro: null }));
                          }}
                          className="sr-only"
                        />
                        {b}
                      </label>
                    ))}
                  </div>
                  {erros.bairro && <p id={`${uid}-erro-bairro`} className="mt-2 text-base font-semibold text-miriti-escuro">{erros.bairro}</p>}
                </fieldset>
                <div>
                  <label htmlFor={`${uid}-rua`} className="text-lg font-bold">Rua e número</label>
                  <input
                    ref={refRua}
                    id={`${uid}-rua`}
                    autoComplete="address-line1"
                    placeholder="Ex: Rua Dr. Assis, 100"
                    value={rua}
                    aria-invalid={!!erros.rua}
                    aria-describedby={erros.rua ? `${uid}-erro-rua` : undefined}
                    onChange={(e) => {
                      setRua(e.target.value);
                      setErros((x) => ({ ...x, rua: null }));
                    }}
                    onBlur={() => aoSair("rua")}
                    className={`campo mt-2 h-14 text-lg ${erros.rua ? "border-miriti-escuro" : ""}`}
                  />
                  {erros.rua && <p id={`${uid}-erro-rua`} className="mt-2 text-base font-semibold text-miriti-escuro">{erros.rua}</p>}
                </div>
              </div>
            )}
          </section>

          <section className="cartao mt-3 flex flex-col gap-5 p-5">
            <div>
              <label htmlFor={`${uid}-nome`} className="text-lg font-bold">Seu nome</label>
              <input
                ref={refNome}
                id={`${uid}-nome`}
                autoComplete="name"
                value={nome}
                aria-invalid={!!erros.nome}
                aria-describedby={erros.nome ? `${uid}-erro-nome` : undefined}
                onChange={(e) => {
                  setNome(e.target.value);
                  setErros((x) => ({ ...x, nome: null }));
                }}
                onBlur={() => aoSair("nome")}
                className={`campo mt-2 h-14 text-lg ${erros.nome ? "border-miriti-escuro" : ""}`}
              />
              {erros.nome && <p id={`${uid}-erro-nome`} className="mt-2 text-base font-semibold text-miriti-escuro">{erros.nome}</p>}
            </div>
            <div>
              <label htmlFor={`${uid}-telefone`} className="text-lg font-bold">Seu WhatsApp</label>
              <input
                ref={refTelefone}
                id={`${uid}-telefone`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(91) 98888-7777"
                value={telefone}
                aria-invalid={!!erros.telefone}
                aria-describedby={erros.telefone ? `${uid}-erro-telefone` : undefined}
                onChange={(e) => {
                  setTelefone(e.target.value);
                  setErros((x) => ({ ...x, telefone: null }));
                }}
                onBlur={() => aoSair("telefone")}
                className={`campo mt-2 h-14 text-lg ${erros.telefone ? "border-miriti-escuro" : ""}`}
              />
              {erros.telefone && <p id={`${uid}-erro-telefone`} className="mt-2 text-base font-semibold text-miriti-escuro">{erros.telefone}</p>}
            </div>
          </section>

          <section aria-labelledby={`${uid}-resumo`} className="cartao mt-3 p-5">
            <h2 id={`${uid}-resumo`} className="text-lg font-extrabold">Resumo</h2>
            <dl className="mt-1 divide-y divide-borda">
              <LinhaValor rotulo="Peixe (estimado)" detalhe={`${formatarQtd(qtd)} kg × ${formatarReais(ag.preco_kg)}`} valor={valores.produto} />
              <LinhaValor rotulo="Taxa Katuu (10%)" valor={valores.taxa} />
              {forma === "entrega" && <LinhaValor rotulo="Entrega" detalhe="valor de teste" valor={valores.entrega} />}
              <div className="flex items-baseline justify-between gap-4 pt-3">
                <dt className="text-lg font-extrabold">Total estimado</dt>
                <dd className="font-titulo text-xl font-extrabold tabular-nums">{formatarReais(valores.total)}</dd>
              </div>
            </dl>
          </section>

          <p className="mt-3 flex gap-3 rounded-2xl border-2 border-azul bg-azul-claro p-4 text-base font-semibold text-tinta">
            <Icone nome="balanca" tamanho={24} className="mt-0.5 shrink-0 text-azul" />
            <span>Você só paga depois que o lote for confirmado na coleta. O valor final segue o peso real.</span>
          </p>
        </form>
      )}

      {/* Barra fixa: total e Reservar sempre à vista, sem precisar rolar; da largura da coluna (max-w-xl) */}
      {!fechado && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl border-t border-borda bg-superficie px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-flutuante sm:rounded-t-3xl sm:max-w-136 sm:border-x sm:px-[15px]">
          <div>
            {erro && <p role="alert" className="mb-3 rounded-2xl bg-miriti-claro p-3 text-base text-miriti-escuro">{erro}</p>}
            <div className="flex items-center gap-3">
              <div className="shrink-0">
                <p className="text-sm text-suave">Total estimado</p>
                <p className="font-titulo text-2xl font-extrabold leading-tight tabular-nums text-tinta">{formatarReais(valores.total)}</p>
              </div>
              <button
                type="submit"
                form={`${uid}-form`}
                disabled={enviando}
                className="degrade-forte flex min-h-14 flex-1 items-center justify-center rounded-2xl px-4 text-lg font-bold disabled:opacity-60"
              >
                {enviando ? "Aguarde…" : "Reservar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-base text-suave">{rotulo}</dt>
      <dd className="text-right text-base font-bold text-tinta">{children}</dd>
    </div>
  );
}

function LinhaValor({ rotulo, detalhe, valor }: { rotulo: string; detalhe?: string; valor: number }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-base text-tinta">
        {rotulo}
        {detalhe && <span className="block text-sm text-suave">{detalhe}</span>}
      </dt>
      <dd className="text-base font-bold tabular-nums text-tinta">{formatarReais(valor)}</dd>
    </div>
  );
}

function Opcao({ grupo, marcada, onEscolher, titulo, children }: { grupo: string; marcada: boolean; onEscolher: () => void; titulo: React.ReactNode; children: React.ReactNode }) {
  return (
    <label
      className={`mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul has-[:focus-visible]:ring-offset-2 ${
        marcada ? "border-azul bg-azul-claro" : "border-borda bg-superficie"
      }`}
    >
      <input type="radio" name={grupo} checked={marcada} onChange={onEscolher} className="sr-only" />
      <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 ${marcada ? "border-azul bg-azul" : "border-suave bg-superficie"}`}>
        {marcada && <span className="size-2.5 rounded-full bg-branco" />}
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-bold leading-snug text-tinta">{titulo}</span>
        <span className="mt-1 block text-base text-suave">{children}</span>
      </span>
    </label>
  );
}
