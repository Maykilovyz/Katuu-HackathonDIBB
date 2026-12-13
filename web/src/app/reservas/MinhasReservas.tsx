"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { supabase, mensagemErro } from "@/lib/supabase";
import { useSessao } from "@/hooks/useSessao";
import { useAgora } from "@/hooks/useAgora";
import { formatarQtd, formatarReais, unidadeQtd } from "@/lib/preco";
import { rotuloDia } from "@/lib/agendamento";
import { StatusReserva } from "@/components/StatusReserva";
import { StatusPedido, quandoReceber } from "@/components/StatusPedido";
import { FotoOferta } from "@/components/FotoOferta";
import { Topo } from "@/components/Topo";
import { Icone } from "@/components/Icone";
import { SELECT_RESERVA_AGENDADA } from "@/components/agendados";
import type { ReservaAgendadaComDetalhes, ReservaComOferta } from "@/lib/tipos";

export function MinhasReservas() {
  const uid = useId();
  const { userId, erro: erroSessao } = useSessao();
  const agora = useAgora();
  const [reservas, setReservas] = useState<ReservaComOferta[] | null>(null);
  const [agendadas, setAgendadas] = useState<ReservaAgendadaComDetalhes[] | null>(null);
  const [codigosEntrega, setCodigosEntrega] = useState<Record<string, { status: "carregando" | "ok" | "erro"; codigo?: string }>>({});
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const sb = supabase();
    sb.from("reservas")
      .select("*, ofertas(*, produtores(id, nome, telefone, comunidade))")
      .eq("cliente_id", userId)
      .order("criada_em", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else setReservas(data as ReservaComOferta[]);
      });
    sb.from("reservas_agendadas")
      .select(SELECT_RESERVA_AGENDADA)
      .eq("cliente_id", userId)
      .order("criada_em", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else setAgendadas(data as ReservaAgendadaComDetalhes[]);
      });
  }, [userId]);

  useEffect(() => {
    const pagasComQr = (agendadas ?? []).filter((r) => r.status === "paga" && Boolean(r.qr_token));
    if (pagasComQr.length === 0) return;

    let ativo = true;
    const sb = supabase();

    Promise.all(
      pagasComQr.map(async (r) => {
        try {
          const { data, error } = await sb.rpc("meu_codigo_entrega", { p_reserva: r.id });
          if (error) throw error;
          const texto = typeof data === "string" ? data.trim() : "";
          if (!/^\d{4}$/.test(texto)) throw new Error("Código inválido");
          return [r.id, { status: "ok" as const, codigo: texto }] as const;
        } catch {
          return [r.id, { status: "erro" as const }] as const;
        }
      }),
    ).then((resultados) => {
      if (!ativo) return;
      setCodigosEntrega((atual) => {
        const proximo = { ...atual };
        for (const [reservaId, estado] of resultados) {
          proximo[reservaId] = estado;
        }
        return proximo;
      });
    });

    return () => {
      ativo = false;
    };
  }, [agendadas]);

  const falha = erro ?? erroSessao;
  const carregando = reservas === null || agendadas === null || agora === null;
  // Pedidos em andamento primeiro (pagar / buscar), depois o histórico
  const emAndamento = (r: ReservaComOferta) => (r.status === "pendente" || r.status === "paga" ? 0 : 1);
  const ordenadas = [...(reservas ?? [])].sort((a, b) => emAndamento(a) - emAndamento(b));
  const agendadaEmAndamento = (r: ReservaAgendadaComDetalhes) => (r.status === "retirada" || r.status === "cancelada" ? 1 : 0);
  const agendadasOrdenadas = [...(agendadas ?? [])].sort((a, b) => agendadaEmAndamento(a) - agendadaEmAndamento(b));
  const kgSalvos = (reservas ?? [])
    .filter((r) => r.status !== "cancelada" && ["kg", "litro"].includes(r.ofertas.unidade))
    .reduce((s, r) => s + Number(r.quantidade), 0);
  const vazio = !carregando && ordenadas.length === 0 && agendadasOrdenadas.length === 0;
  const duasListas = agendadasOrdenadas.length > 0 && ordenadas.length > 0;

  return (
    <>
      <Topo />
      <h1 className="mt-1 text-[2rem] font-extrabold leading-tight">Meus pedidos</h1>

      {falha && (
        <div role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={() => window.location.reload()} className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro">
            Tentar de novo
          </button>
        </div>
      )}

      {!falha && carregando && <div className="cartao mt-5 h-40 animate-pulse" />}

      {!falha && vazio && (
        <div className="cartao mt-5 p-8 text-center">
          <p className="text-lg font-bold">Você ainda não fez pedidos</p>
          <p className="mt-1 text-base text-suave">Reserve hoje o peixe de amanhã.</p>
          <Link href="/agendar" className="botao-primario mt-5 min-h-14">Ver peixe para reservar</Link>
        </div>
      )}

      {!falha && !carregando && agendadasOrdenadas.length > 0 && (
        <section aria-labelledby={duasListas ? `${uid}-agendados` : undefined}>
          {duasListas && <h2 id={`${uid}-agendados`} className="mt-5 text-xl font-extrabold">Peixe agendado</h2>}
          <ul className="mt-4 flex flex-col gap-3">
            {agendadasOrdenadas.map((r) => {
              const ag = r.agendamentos;
              const conferida = r.total != null;
              return (
                <li key={r.id}>
                  <Link href={`/pedido/${r.id}`} className="cartao block p-3">
                    <div className="flex items-center gap-3">
                      <FotoOferta url={ag.especies.foto_url} categoria="peixe" alt={ag.especies.nome} tamanhoIcone={28} className="size-16 shrink-0 rounded-2xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold">{ag.especies.nome}</p>
                        <p className="truncate text-base text-suave">Agendado · {rotuloDia(ag.dia_coleta, new Date(agora!))}</p>
                        <p className="truncate text-base text-suave">
                          {formatarQtd(conferida ? Number(r.peso_real_kg) : r.quantidade_kg)} kg ·{" "}
                          <strong className="font-bold text-tinta">{formatarReais(conferida ? Number(r.total) : r.total_estimado)}</strong>
                          {conferida ? "" : " estimado"}
                        </p>
                        <div className="mt-1">
                          <StatusPedido status={r.status} quando={quandoReceber(r, agora!)} />
                        </div>
                      </div>
                      <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
                    </div>
                    {/* Na hora de buscar, o código já está aqui: sem precisar abrir o pedido */}
                    {r.status === "paga" && (
                      <p className="mt-3 flex items-center justify-between rounded-2xl bg-marinho px-4 py-2 text-branco">
                        <span className="text-base font-semibold">Seu código</span>
                        {r.qr_token ? (
                          codigosEntrega[r.id]?.status === "ok" && codigosEntrega[r.id]?.codigo ? (
                            <span className="font-titulo text-2xl font-extrabold tracking-[0.25em] text-folha">
                              {codigosEntrega[r.id].codigo}
                            </span>
                          ) : codigosEntrega[r.id]?.status === "erro" ? (
                            <span className="text-sm font-semibold text-branco/80">Ver no pedido</span>
                          ) : (
                            <span className="text-sm font-semibold text-branco/80">Carregando…</span>
                          )
                        ) : (
                          <span className="font-titulo text-2xl font-extrabold tracking-[0.25em] text-folha">{r.codigo_retirada}</span>
                        )}
                      </p>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!falha && !carregando && ordenadas.length > 0 && (
        <section aria-labelledby={duasListas ? `${uid}-fecha-o-dia` : undefined}>
          {duasListas && <h2 id={`${uid}-fecha-o-dia`} className="mt-8 text-xl font-extrabold">Fecha o Dia</h2>}
          {kgSalvos > 0 && (
            <section className="relative mt-5 overflow-hidden rounded-3xl bg-marinho p-5 text-branco">
              <div aria-hidden className="faixa-katuu absolute inset-0" />
              <p className="relative text-lg font-semibold leading-snug">
                Você já salvou <strong className="font-titulo text-[1.6rem] font-extrabold text-folha">{formatarQtd(kgSalvos)} kg</strong> de comida do lixo.
              </p>
            </section>
          )}

          <ul className="mt-4 flex flex-col gap-3">
            {ordenadas.map((r) => (
              <li key={r.id}>
                <Link href={`/reserva/${r.id}`} className="cartao block p-3">
                  <div className="flex items-center gap-3">
                    <FotoOferta url={r.ofertas.foto_url} categoria={r.ofertas.categoria} alt={r.ofertas.produto} tamanhoIcone={28} className="size-16 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-bold">{r.ofertas.produto}</p>
                      <p className="truncate text-base text-suave">
                        {formatarQtd(r.quantidade)} {unidadeQtd(r.ofertas.unidade, r.quantidade)} · {formatarReais(r.total)}
                      </p>
                      <div className="mt-1"><StatusReserva status={r.status} /></div>
                    </div>
                    <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
                  </div>
                  {/* Na hora de buscar, o código já está aqui: sem precisar abrir o pedido */}
                  {r.status === "paga" && (
                    <p className="mt-3 flex items-center justify-between rounded-2xl bg-marinho px-4 py-2 text-branco">
                      <span className="text-base font-semibold">Seu código</span>
                      <span className="font-titulo text-2xl font-extrabold tracking-[0.25em] text-folha">{r.codigo_retirada}</span>
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
