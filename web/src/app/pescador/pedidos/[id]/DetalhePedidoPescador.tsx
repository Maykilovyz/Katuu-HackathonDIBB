"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { rotuloDia } from "@/lib/agendamento";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { mensagemErro } from "@/lib/supabase";
import { useAgora } from "@/hooks/useAgora";
import { Confirmar } from "@/components/Confirmar";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { ehUuid } from "@/components/agendados";
import {
  adiantarDemo,
  avisarLoteNaoSaiDemo,
  confirmarPedidoDemo,
  horaCurta,
  kgEfetivo,
} from "../../dados";
import { usePainelPescador } from "../../usePescadorDemo";
import { ErroPescador, SeletorPescadorDemo } from "../../componentes";

export function DetalhePedidoPescador() {
  const { id } = useParams<{ id: string }>();
  const agora = useAgora();
  const { produtorId, painel, erro, carregando, recarregar, escolherPescador } = usePainelPescador();
  const [ocupado, setOcupado] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [confirmarAdiantar, setConfirmarAdiantar] = useState(false);
  const [confirmarNaoSai, setConfirmarNaoSai] = useState(false);

  if (produtorId === null) {
    return <SeletorPescadorDemo onEscolher={escolherPescador} />;
  }

  if (!ehUuid(id)) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold text-tinta">Pedido não encontrado.</p>
          <Link href="/pescador/pedidos" className="botao-primario mt-4 min-h-14">
            Voltar para pedidos
          </Link>
        </div>
      </main>
    );
  }

  if (erro && !painel) {
    return (
      <main className="pt-4">
        <ErroPescador erro={erro} onTentar={recarregar} />
      </main>
    );
  }

  if (carregando || !painel || agora === null) {
    return (
      <main className="px-4 pt-4" aria-busy>
        <div className="h-44 animate-pulse rounded-3xl bg-borda" />
        <div className="cartao mt-4 h-44 animate-pulse" />
        <div className="cartao mt-3 h-24 animate-pulse" />
      </main>
    );
  }

  const reserva = painel.reservas.find((r) => r.id === id);

  if (!reserva) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold text-tinta">Pedido não encontrado para {painel.produtor.nome}.</p>
          <Link href="/pescador/pedidos" className="botao-primario mt-4 min-h-14">
            Ver pedidos agendados
          </Link>
        </div>
      </main>
    );
  }

  const kg = kgEfetivo(reserva);
  const dia = rotuloDia(reserva.dia_coleta, new Date(agora));
  const horarioColeta = horaCurta(reserva.coleta_inicio);
  const valorAdiantar = Math.min(100, Math.max(1, Math.round(Number(reserva.valor_pescador))));
  const ativoParaAcao = reserva.status === "reservada" || reserva.status === "conferida";

  const reservaId = reserva.id;

  async function confirmarPedido() {
    if (!produtorId) return;
    setOcupado(true);
    setErroAcao(null);
    try {
      await confirmarPedidoDemo(produtorId, reservaId);
      await recarregar();
    } catch (e) {
      setErroAcao(mensagemErro(e));
    }
    setOcupado(false);
  }

  async function executarAdiantar() {
    if (!produtorId) return;
    setOcupado(true);
    setErroAcao(null);
    try {
      await adiantarDemo(produtorId, reservaId, valorAdiantar);
      await recarregar();
      setConfirmarAdiantar(false);
    } catch (e) {
      setErroAcao(mensagemErro(e));
    }
    setOcupado(false);
  }

  async function executarNaoSai() {
    if (!produtorId) return;
    setOcupado(true);
    setErroAcao(null);
    try {
      await avisarLoteNaoSaiDemo(produtorId, reservaId);
      await recarregar();
      setConfirmarNaoSai(false);
    } catch (e) {
      setErroAcao(mensagemErro(e));
    }
    setOcupado(false);
  }

  const textoPagamento =
    reserva.status === "paga" || reserva.status === "retirada"
      ? { principal: "Comprador já pagou após a conferência", sub: "Pagamento de teste confirmado na coleta" }
      : reserva.status === "cancelada"
        ? { principal: "Reserva cancelada", sub: "Nenhum valor foi cobrado do comprador" }
        : { principal: "Comprador confirmou a reserva", sub: "Ele paga depois da conferência do lote" };

  return (
    <main className="pb-10">
      <div className="relative">
        <FotoOferta
          url={reserva.especie_foto_url}
          categoria="peixe"
          alt={reserva.especie_nome}
          mostrarSelo
          tamanhoIcone={64}
          className="h-44 w-full sm:rounded-b-[1.75rem]"
        />
        <Link
          href="/pescador/pedidos"
          aria-label="Voltar para pedidos"
          className="absolute left-3 top-3 grid size-12 place-items-center rounded-full bg-superficie text-marinho shadow-cartao"
        >
          <Icone nome="voltar" tamanho={22} />
        </Link>
        <Link
          href="/pescador/regras"
          aria-label="Ver regras e defeso na Adepará"
          className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-superficie text-marinho shadow-cartao"
        >
          <Icone nome="ajuda" tamanho={22} />
        </Link>
      </div>

      <div className="px-4 pt-4">
        <p className="text-base font-bold text-azul">
          Pedido para {dia} · coleta às {horarioColeta}
        </p>
        <h1 className="mt-1 text-[1.8rem] font-extrabold leading-tight text-tinta">
          {formatarQtd(kg)} kg de {reserva.especie_nome.toLowerCase()} inteiro
        </h1>
        <p className="mt-1 text-base text-suave">
          {reserva.peso_real_kg != null ? "Valor conferido" : "Valor reservado"}:{" "}
          <strong className="font-extrabold text-tinta">{formatarReais(reserva.valor_pescador)}</strong>{" "}
          ({formatarReais(reserva.preco_kg)}/kg)
        </p>

        {/* 3 checagens do pedido */}
        <ul aria-label="Checagens do pedido" className="cartao mt-4 divide-y divide-borda px-4">
          <li className="flex items-center justify-between gap-3 py-3.5">
            <span className="text-base font-semibold text-tinta">
              {reserva.em_defeso ? "Espécie em período de defeso" : "Espécie liberada, fora do defeso"}
            </span>
            {reserva.em_defeso ? (
              <span className="rounded-full bg-miriti-claro px-2.5 py-1 text-sm font-bold text-miriti-escuro">
                Defeso
              </span>
            ) : (
              <Icone nome="check" tamanho={22} espessura={2.5} className="shrink-0 text-folha-forte" />
            )}
          </li>
          <li className="flex items-center justify-between gap-3 py-3.5">
            <span className="text-base font-semibold text-tinta">Peixe inteiro, in natura, no gelo</span>
            <Icone nome="check" tamanho={22} espessura={2.5} className="shrink-0 text-folha-forte" />
          </li>
          <li className="flex items-center justify-between gap-3 py-3.5">
            <div>
              <span className="block text-base font-semibold text-tinta">{textoPagamento.principal}</span>
              <span className="block text-sm text-suave">{textoPagamento.sub}</span>
            </div>
            {reserva.status !== "cancelada" && (
              <Icone nome="check" tamanho={22} espessura={2.5} className="shrink-0 text-folha-forte" />
            )}
          </li>
        </ul>

        {/* Cartão do comprador */}
        <section aria-label="Comprador" className="cartao mt-3 flex items-center gap-3 p-4">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full bg-marinho font-titulo text-xl font-extrabold text-branco"
          >
            {reserva.cliente_nome.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold text-tinta">{reserva.cliente_nome}</p>
            <p className="text-base text-suave">
              {reserva.pedidos_do_comprador === 1
                ? "1 pedido com você"
                : `${reserva.pedidos_do_comprador} pedidos com você`}
            </p>
          </div>
        </section>

        {/* Cartão de adiantamento */}
        {ativoParaAcao && !reserva.adiantamento_em && (
          <section className="mt-3 flex items-center justify-between gap-3 rounded-3xl border border-borda bg-marinho-claro/65 p-4">
            <div className="min-w-0">
              <p className="text-base text-tinta">Precisa de gelo e combustível?</p>
              <p className="text-base font-extrabold text-tinta">Adiante até R$ 100</p>
            </div>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => setConfirmarAdiantar(true)}
              className="min-h-12 shrink-0 rounded-full bg-superficie px-5 text-base font-bold text-azul shadow-cartao hover:bg-azul-claro disabled:opacity-60"
            >
              Adiantar
            </button>
          </section>
        )}

        {reserva.adiantamento_em && reserva.adiantamento_valor != null && (
          <section className="mt-3 rounded-3xl border border-azul/30 bg-azul-claro p-4">
            <p className="text-base font-extrabold text-tinta">
              Adiantamento simulado registrado: {formatarReais(reserva.adiantamento_valor)}
            </p>
            <p className="mt-1 text-sm text-tinta">
              Adiantamento simulado (demonstração). Parceiro financeiro a definir.
            </p>
          </section>
        )}

        {erroAcao && (
          <p role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base font-semibold text-miriti-escuro">
            {erroAcao}
          </p>
        )}

        {/* Ações do pedido */}
        <section className="mt-5">
          {reserva.status === "cancelada" ? (
            <div className="cartao p-5 text-center">
              <p className="text-lg font-extrabold text-tinta">Reserva cancelada</p>
              <p className="mt-1 text-base text-suave">
                Os quilos voltaram para o agendamento e nada foi cobrado do comprador.
              </p>
              <Link href="/pescador/pedidos" className="botao-secundario mt-4 min-h-12 text-base">
                Voltar para pedidos
              </Link>
            </div>
          ) : reserva.status === "paga" || reserva.status === "retirada" ? (
            <div className="rounded-3xl border border-turquesa-forte/30 bg-turquesa-claro p-5 text-tinta">
              <p className="text-lg font-extrabold">
                {reserva.status === "retirada" ? "Pedido entregue" : "Pedido pago pelo comprador"}
              </p>
              <p className="mt-1 text-base">
                Valor do pescador: <strong>{formatarReais(reserva.valor_pescador)}</strong> (Pix de teste).
              </p>
            </div>
          ) : (
            <>
              {reserva.confirmada_pescador_em ? (
                <div
                  role="status"
                  className="flex items-center gap-3 rounded-2xl border border-turquesa-forte/30 bg-turquesa-claro p-4 text-tinta"
                >
                  <Icone nome="check" tamanho={22} espessura={2.5} className="shrink-0 text-turquesa-forte" />
                  <p className="text-base font-bold">
                    Pedido confirmado por você. Aguardando a coleta e conferência do lote.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={confirmarPedido}
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-marinho px-6 text-lg font-bold text-branco shadow-flutuante hover:bg-marinho-escuro disabled:opacity-60"
                >
                  <Icone nome="check" tamanho={22} espessura={2.5} />
                  {ocupado ? "Aguarde…" : "Confirmar pedido"}
                </button>
              )}

              <p className="mt-4 text-center text-sm text-suave">
                Se o lote não sair, você avisa aqui e a reserva é cancelada sem custo para o comprador.
              </p>

              <button
                type="button"
                disabled={ocupado}
                onClick={() => setConfirmarNaoSai(true)}
                className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro hover:bg-miriti-claro"
              >
                Avisar que não vai sair
              </button>
            </>
          )}
        </section>
      </div>

      <Confirmar
        aberto={confirmarAdiantar}
        titulo={`Adiantar ${formatarReais(valorAdiantar)} para esta viagem?`}
        texto="Adiantamento simulado (demonstração). Parceiro financeiro a definir. Nenhum dinheiro real é transferido."
        manter="Não adiantar"
        confirmar="Sim, adiantar"
        ocupado={ocupado}
        onFechar={() => setConfirmarAdiantar(false)}
        onConfirmar={executarAdiantar}
      />

      <Confirmar
        aberto={confirmarNaoSai}
        titulo={`Avisar que ${formatarQtd(kg)} kg de ${reserva.especie_nome} para ${reserva.cliente_nome} não vão sair?`}
        texto="A reserva é cancelada sem custo para o comprador e os quilos voltam para o agendamento."
        manter="Manter pedido"
        confirmar="Sim, avisar que não sai"
        ocupado={ocupado}
        onFechar={() => setConfirmarNaoSai(false)}
        onConfirmar={executarNaoSai}
      />
    </main>
  );
}
