"use client";

/* eslint-disable @next/next/no-img-element -- QR gerado localmente em data URL */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { supabase, garantirSessao, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { divisaoPix, formatarJanela, rotuloDia, valoresEstimados } from "@/lib/agendamento";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { Confirmar } from "@/components/Confirmar";
import { LinhaDoTempo } from "@/components/LinhaDoTempo";
import { PixDeTeste } from "@/components/PixDeTeste";
import { StatusPedido, quandoReceber } from "@/components/StatusPedido";
import { TextoInteiro } from "@/components/TextoInteiro";
import { SELECT_RESERVA_AGENDADA, ehUuid, nomeCanal } from "@/components/agendados";
import type { ReservaAgendadaComDetalhes } from "@/lib/tipos";

type Acao = "demo_conferir_lote" | "confirmar_pagamento_agendado" | "cancelar_reserva_agendada";

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Acompanhamento do peixe agendado: reservado → lote conferido → pago → retirado. */
export function DetalhePedido() {
  const { id } = useParams<{ id: string }>();
  const divisaoId = useId();
  const agora = useAgora();
  const [reserva, setReserva] = useState<ReservaAgendadaComDetalhes | null>(null);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  const [erroCarga, setErroCarga] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [qr, setQr] = useState<{ conteudo: string; url: string } | null>(null);
  const [codigoEntrega, setCodigoEntrega] = useState<string | null>(null);
  const [carregandoCodigo, setCarregandoCodigo] = useState(false);
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);

  const carregar = useCallback(() => {
    // Link quebrado (id que não é uuid): a tela já mostra "não encontrado"
    if (!ehUuid(id)) return Promise.resolve();
    return garantirSessao()
      .then(() => supabase().from("reservas_agendadas").select(SELECT_RESERVA_AGENDADA).eq("id", id).maybeSingle())
      .then(({ data, error }) => {
        if (error) return setErroCarga(true);
        if (!data) return setNaoEncontrada(true);
        setErroCarga(false);
        setReserva(data as ReservaAgendadaComDetalhes);
      })
      .catch(() => setErroCarga(true));
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Atualiza sozinho quando o lote é conferido ou o pagamento entra
  useEffect(() => {
    const sb = supabase();
    const canal = sb
      .channel(nomeCanal(`pedido-${id}`))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reservas_agendadas", filter: `id=eq.${id}` }, () => carregar())
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [id, carregar]);

  const temQrVerificacao = Boolean(reserva?.qr_token);

  const carregarCodigoEntrega = useCallback(async (reservaId: string) => {
    setCarregandoCodigo(true);
    setErroCodigo(null);
    try {
      await garantirSessao();
      const { data, error } = await comTempoLimite(supabase().rpc("meu_codigo_entrega", { p_reserva: reservaId }));
      if (error) throw error;
      const texto = typeof data === "string" ? data.trim() : "";
      if (!/^\d{4}$/.test(texto)) throw new Error("Não foi possível carregar o código de entrega.");
      setCodigoEntrega(texto);
    } catch (e) {
      setCodigoEntrega(null);
      setErroCodigo(mensagemErro(e));
    } finally {
      setCarregandoCodigo(false);
    }
  }, []);

  useEffect(() => {
    if (reserva?.status !== "paga" || !reserva.qr_token) return;
    let ativo = true;
    const reservaId = reserva.id;
    Promise.resolve().then(() => {
      if (ativo) void carregarCodigoEntrega(reservaId);
    });
    return () => {
      ativo = false;
    };
  }, [reserva?.id, reserva?.status, reserva?.qr_token, carregarCodigoEntrega]);

  // Depois de pagar: com qr_token, o QR abre /verificar/<token>; sem qr_token (demo), mantém o formato atual
  const conteudoQr =
    reserva?.status === "paga"
      ? temQrVerificacao
        ? typeof window !== "undefined"
          ? `${window.location.origin}/verificar/${encodeURIComponent(reserva.qr_token!)}`
          : `/verificar/${encodeURIComponent(reserva.qr_token!)}`
        : `KATUU-${reserva.codigo_retirada}-${reserva.id}`
      : null;
  const qrUrl = conteudoQr && qr?.conteudo === conteudoQr ? qr.url : null;
  useEffect(() => {
    if (!conteudoQr) return;
    let ativo = true;
    QRCode.toDataURL(conteudoQr, { margin: 1, width: 240, color: { dark: "#06304f" } }).then((url) => {
      if (ativo) setQr({ conteudo: conteudoQr, url });
    });
    return () => {
      ativo = false;
    };
  }, [conteudoQr]);

  // Ao avançar de fase (reservada → conferida → paga), volta ao topo para o Pix/QR aparecer sem rolar
  const statusAnterior = useRef(reserva?.status);
  useEffect(() => {
    if (reserva?.status && statusAnterior.current && statusAnterior.current !== reserva.status) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    statusAnterior.current = reserva?.status;
  }, [reserva?.status]);

  async function acao(fn: Acao) {
    setOcupado(true);
    setErro(null);
    try {
      const { error } = await comTempoLimite(supabase().rpc(fn, { p_reserva_id: id }));
      if (error) throw error;
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    }
    setOcupado(false);
  }

  if (naoEncontrada || !ehUuid(id)) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold">Pedido não encontrado neste celular.</p>
          <Link href="/reservas" className="botao-primario mt-4 min-h-14">Ver meus pedidos</Link>
        </div>
      </main>
    );
  }
  if (erroCarga && !reserva) {
    return (
      <main className="p-4">
        <div role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={() => carregar()} className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro">
            Tentar de novo
          </button>
        </div>
      </main>
    );
  }
  if (!reserva || agora === null) return <div className="cartao m-4 h-96 animate-pulse" />;

  const ag = reserva.agendamentos;
  const especie = ag.especies;
  const dia = rotuloDia(ag.dia_coleta, new Date(agora));
  const janela = formatarJanela(ag.coleta_inicio, ag.coleta_fim);
  const entrega = reserva.entrega === "entrega";
  const pct = `${Math.round(Number(reserva.taxa_pct) * 100)}%`;
  const estimado = valoresEstimados({ quantidadeKg: reserva.quantidade_kg, precoKg: reserva.preco_kg, taxaEntrega: reserva.taxa_entrega });
  const conferido = reserva.peso_real_kg != null;
  const kg = `${formatarQtd(reserva.quantidade_kg)} kg`;
  const divisao = divisaoPix(reserva);
  const podeCancelar = reserva.status === "reservada" || reserva.status === "conferida";

  return (
    <main className="px-4 pt-3">
      <Link href="/reservas" className="inline-flex min-h-11 items-center gap-1 rounded-full bg-superficie pl-3 pr-4 text-base font-bold text-marinho shadow-cartao">
        <Icone nome="voltar" tamanho={20} /> Meus pedidos
      </Link>

      {/* Cabeçalho compacto: com o lote conferido, o Pix tem que caber na primeira tela */}
      <section className="cartao mt-3 flex items-center gap-3 p-3">
        <FotoOferta url={especie.foto_url} categoria="peixe" alt={especie.nome} tamanhoIcone={24} className="size-14 shrink-0 self-start rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold leading-tight">{especie.nome}</h1>
          <p className="truncate text-base text-suave">
            {conferido ? `${formatarQtd(reserva.peso_real_kg!)} kg (peso real)` : `${kg} estimados`} · {ag.produtores.nome}
          </p>
          <div className="mt-1">
            <StatusPedido status={reserva.status} quando={quandoReceber(reserva, agora)} />
          </div>
        </div>
      </section>

      <LinhaDoTempo status={reserva.status} entrega={reserva.entrega} />

      {reserva.status === "reservada" && (
        <section className="cartao mt-3 p-5">
          <h2 className="text-lg font-extrabold leading-snug">
            Aguardando a conferência na coleta ({dia}, {janela})
          </h2>
          <p className="mt-1 text-base text-suave">O lote é pesado na coleta. Depois disso, você paga o valor do peso real.</p>
          <dl className="mt-2 divide-y divide-borda">
            <LinhaValor rotulo="Peixe (estimado)" detalhe={`${kg} × ${formatarReais(reserva.preco_kg)}`} valor={estimado.produto} />
            <LinhaValor rotulo={`Taxa Katuu (${pct})`} valor={estimado.taxa} />
            {entrega && <LinhaValor rotulo="Entrega" detalhe="valor de teste" valor={Number(reserva.taxa_entrega)} />}
            <LinhaTotal rotulo="Total estimado" valor={Number(reserva.total_estimado)} />
          </dl>
          <p className="mt-3 flex gap-3 rounded-2xl border-2 border-azul bg-azul-claro p-4 text-base font-semibold text-tinta">
            <Icone nome="balanca" tamanho={24} className="mt-0.5 shrink-0 text-azul" />
            <span>Você só paga depois que o lote for confirmado na coleta.</span>
          </p>
          <div className="mt-4 rounded-2xl border-2 border-dashed border-borda p-4">
            <button type="button" disabled={ocupado} onClick={() => acao("demo_conferir_lote")} className="botao-secundario min-h-14 text-base">
              {ocupado ? "Aguarde…" : "Simular conferência"}
            </button>
            <p className="mt-2 text-center text-sm text-suave">(demonstração) Na operação real, o agente de campo pesa e confere o lote.</p>
          </div>
        </section>
      )}

      {reserva.status === "conferida" && (
        <>
          {/* Primeiro o que fazer agora (pagar), sem rolar; o detalhe do lote vem embaixo */}
          <section className="cartao mt-3 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-extrabold">Pague com Pix</h2>
              <p className="text-right">
                <span className="block text-sm text-suave">Total a pagar</span>
                <span className="font-titulo text-2xl font-extrabold tabular-nums text-tinta">{formatarReais(Number(reserva.total))}</span>
              </p>
            </div>
            <PixDeTeste
              valor={Number(reserva.total)}
              txid={reserva.id.replace(/-/g, "").slice(0, 25)}
              recebedor="Katuu"
              ocupado={ocupado}
              onPaguei={() => acao("confirmar_pagamento_agendado")}
            />
          </section>

          <section className="cartao mt-3 p-5">
            <h2 className="text-lg font-extrabold">Lote conferido</h2>
            <dl className="mt-1 divide-y divide-borda">
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-base text-tinta">
                  Peso real
                  <span className="block text-sm text-suave">você reservou {kg} estimados</span>
                </dt>
                <dd className="font-titulo text-xl font-extrabold tabular-nums">{formatarQtd(reserva.peso_real_kg ?? 0)} kg</dd>
              </div>
              <LinhaValor rotulo="Peixe" detalhe={`${formatarQtd(reserva.peso_real_kg ?? 0)} kg × ${formatarReais(reserva.preco_kg)}`} valor={Number(reserva.valor_produto)} />
              <LinhaValor rotulo={`Taxa Katuu (${pct})`} valor={Number(reserva.valor_taxa)} />
              {entrega && <LinhaValor rotulo="Entrega" detalhe="valor de teste" valor={Number(reserva.taxa_entrega)} />}
              <LinhaTotal rotulo="Total a pagar" valor={Number(reserva.total)} />
            </dl>
          </section>

          <section aria-labelledby={divisaoId} className="cartao mt-3 p-5">
            <h2 id={divisaoId} className="text-lg font-extrabold">Como o seu Pix se divide</h2>
            <dl className={`mt-3 grid gap-2 ${divisao.entregador > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
              <Parte rotulo="Pescador" valor={divisao.pescador} />
              {divisao.entregador > 0 && <Parte rotulo="Entregador" valor={divisao.entregador} />}
              <Parte rotulo="Katuu" valor={divisao.katuu} />
            </dl>
          </section>
        </>
      )}

      {reserva.status === "paga" && (
        <>
          <section className="relative mt-3 overflow-hidden rounded-3xl bg-marinho p-5 text-center text-branco">
            <div aria-hidden className="faixa-katuu absolute inset-0" />
            <p className="relative text-base font-semibold">Seu código</p>
            {temQrVerificacao ? (
              codigoEntrega ? (
                <p data-testid="codigo-retirada" className="relative font-titulo text-[3rem] font-extrabold leading-tight tracking-[0.3em] text-folha">
                  {codigoEntrega}
                </p>
              ) : carregandoCodigo ? (
                <p className="relative py-3 text-base font-semibold text-branco/85">Carregando código…</p>
              ) : (
                <div role="alert" className="relative my-2 rounded-2xl bg-marinho-escuro/80 p-3 text-sm text-branco">
                  <p>{erroCodigo ?? "Não foi possível carregar seu código."}</p>
                  <button
                    type="button"
                    onClick={() => carregarCodigoEntrega(reserva.id)}
                    className="mt-2 inline-flex min-h-10 items-center justify-center rounded-xl bg-branco px-4 text-sm font-bold text-marinho"
                  >
                    Tentar de novo
                  </button>
                </div>
              )
            ) : (
              <p data-testid="codigo-retirada" className="relative font-titulo text-[3rem] font-extrabold leading-tight tracking-[0.3em] text-folha">
                {reserva.codigo_retirada}
              </p>
            )}
            <p className="relative text-base">{entrega ? "Mostre o código ou o QR para quem entregar." : "Mostre o código ou o QR na hora de pegar o peixe."}</p>
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={
                  temQrVerificacao
                    ? codigoEntrega
                      ? `QR Code do pedido, código ${codigoEntrega}`
                      : "QR Code de verificação do pedido"
                    : `QR Code do pedido, código ${reserva.codigo_retirada}`
                }
                className="relative mx-auto mt-4 size-44 rounded-2xl"
              />
            ) : (
              <div className="relative mx-auto mt-4 size-44 rounded-2xl bg-marinho-escuro" />
            )}
          </section>

          <section className="cartao mt-3 p-5">
            <dl className="divide-y divide-borda">
              {entrega ? (
                <>
                  <Linha rotulo="Entrega em">{reserva.endereco_entrega}</Linha>
                  <Linha rotulo="Quando">
                    {maiuscula(dia)}
                    {ag.rotas ? `, ${ag.rotas.janela_entrega}` : ""}
                    {ag.rotas && <span className="block font-normal text-suave">{ag.rotas.nome}</span>}
                  </Linha>
                </>
              ) : (
                <>
                  <Linha rotulo="Onde buscar">
                    <TextoInteiro>{ag.ponto_retirada}</TextoInteiro>
                  </Linha>
                  <Linha rotulo="Quando">
                    {maiuscula(dia)}, {janela}
                  </Linha>
                </>
              )}
              <Linha rotulo="Valor pago">{formatarReais(Number(reserva.total))}</Linha>
            </dl>
            {!entrega && <p className="mt-3 rounded-2xl bg-miriti-claro p-4 text-base font-semibold text-miriti-escuro">Leve caixa de isopor com gelo.</p>}
          </section>
        </>
      )}

      {reserva.status === "retirada" && (
        <section className="mt-3 flex items-center gap-3 rounded-3xl border-2 border-azul bg-superficie p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-azul text-branco">
            <Icone nome="check" tamanho={24} />
          </span>
          <p className="text-lg font-bold text-azul">Entregue. Bom proveito!</p>
        </section>
      )}

      {reserva.status === "cancelada" && (
        <section className="cartao mt-3 p-6 text-center">
          <p className="text-lg font-bold">Pedido cancelado</p>
          <p className="mt-1 text-base text-suave">Nada foi cobrado.</p>
          <Link href="/agendar" className="botao-primario mt-5 min-h-14 text-base">Reservar outro peixe</Link>
        </section>
      )}

      {erro && <p role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">{erro}</p>}

      {podeCancelar && (
        <>
          <button type="button" onClick={() => setConfirmarCancelar(true)} className="mx-auto my-6 block min-h-11 px-4 text-base text-suave underline">
            Cancelar pedido
          </button>
          <Confirmar
            aberto={confirmarCancelar}
            titulo={`Cancelar a reserva de ${kg} de ${especie.nome}?`}
            texto="Nada foi cobrado. Os quilos voltam para outras pessoas reservarem."
            manter="Manter pedido"
            confirmar="Sim, cancelar"
            ocupado={ocupado}
            onFechar={() => setConfirmarCancelar(false)}
            onConfirmar={async () => {
              await acao("cancelar_reserva_agendada");
              setConfirmarCancelar(false);
            }}
          />
        </>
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

function LinhaTotal({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 pt-3">
      <dt className="text-lg font-extrabold">{rotulo}</dt>
      <dd className="font-titulo text-xl font-extrabold tabular-nums">{formatarReais(valor)}</dd>
    </div>
  );
}

function Parte({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="rounded-2xl bg-fundo px-2 py-3 text-center">
      <dt className="text-sm font-semibold text-suave">{rotulo}</dt>
      <dd className="font-titulo text-lg font-extrabold tabular-nums text-tinta">{formatarReais(valor)}</dd>
    </div>
  );
}
