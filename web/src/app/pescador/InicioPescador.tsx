"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { primeiroNome } from "@/lib/nomes";
import { formatarQtd, formatarReais, formatarReaisCurto } from "@/lib/preco";
import { rotuloDia } from "@/lib/agendamento";
import { useAgora } from "@/hooks/useAgora";
import { Icone } from "@/components/Icone";
import { LogoKatuu } from "@/components/Logo";
import { horaCurta, kgEfetivo, type ReservaPescador } from "./dados";
import { usePainelPescador } from "./usePescadorDemo";
import { ErroPescador, MarcaDaguaVerOPeso, MenuPescadorDialog, SeletorPescadorDemo } from "./componentes";

function seloDestaque(r: ReservaPescador): string {
  if (r.status === "paga") return "Pago";
  if (r.status === "retirada") return "Entregue";
  if (r.status === "conferida") return "Lote conferido";
  if (r.confirmada_pescador_em) return "Confirmado";
  return "Valor reservado";
}

export function InicioPescador() {
  const atalhosId = useId();
  const pedidoId = useId();
  const saldoId = useId();
  const agora = useAgora();
  const { produtorId, painel, erro, carregando, recarregar, escolherPescador } = usePainelPescador();
  const [menuAberto, setMenuAberto] = useState(false);

  if (produtorId === null) {
    return <SeletorPescadorDemo onEscolher={escolherPescador} />;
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
        <div className="h-44 animate-pulse rounded-3xl bg-marinho/20" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="cartao h-24 animate-pulse" />
          <div className="cartao h-24 animate-pulse" />
        </div>
        <div className="cartao mt-4 h-44 animate-pulse" />
      </main>
    );
  }

  const ativas = painel.reservas.filter((r) => r.status !== "cancelada");
  const pedidosAmanha = ativas.filter((r) => r.dia_coleta === painel.amanha_belem);
  const destaque =
    pedidosAmanha.find((r) => r.status === "reservada" && !r.confirmada_pescador_em) ??
    pedidosAmanha.find((r) => r.status !== "retirada") ??
    pedidosAmanha[0] ??
    ativas.find((r) => r.status !== "retirada") ??
    null;

  const ehAmanha = destaque?.dia_coleta === painel.amanha_belem;
  const tituloDestaque = destaque
    ? ehAmanha
      ? "Pedido de amanhã"
      : `Pedido para ${rotuloDia(destaque.dia_coleta, new Date(agora))}`
    : "Pedido de amanhã";

  return (
    <main className="pb-6">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-marinho px-4 pb-6 pt-4 text-branco">
        <MarcaDaguaVerOPeso />
        <div className="relative flex items-center justify-between gap-3">
          <Link href="/pescador" aria-label="Katuu, início do pescador" className="flex min-h-11 items-center">
            <LogoKatuu fundo="escuro" largura={128} prioridade />
          </Link>
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            aria-label="Abrir menu e trocar pescador"
            className="grid size-12 place-items-center rounded-full bg-branco/15 text-branco hover:bg-branco/25"
          >
            <Icone nome="menu" tamanho={22} />
          </button>
        </div>

        <p className="relative mt-4 text-base text-branco/95">
          Bom dia, {primeiroNome(painel.produtor.nome)}
        </p>
        <h1 className="relative mt-1 text-[1.75rem] font-extrabold leading-tight text-branco">
          Você tem {painel.pedidos_amanha} {painel.pedidos_amanha === 1 ? "pedido" : "pedidos"} para amanhã
        </h1>
      </header>

      <div className="px-4">
        <section aria-labelledby={atalhosId} className="mt-5">
          <h2 id={atalhosId} className="sr-only">Atalhos do pescador</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/pescador/pedidos"
              className="flex min-h-24 flex-col justify-between rounded-3xl bg-marinho p-4 text-branco shadow-cartao transition-transform active:scale-[0.99]"
            >
              <Icone nome="peixe" tamanho={24} />
              <span className="mt-3 text-base font-extrabold">Pedidos</span>
            </Link>
            <Link
              href="/pescador/conta"
              className="cartao flex min-h-24 flex-col justify-between p-4 text-tinta transition-transform active:scale-[0.99]"
            >
              <Icone nome="carteira" tamanho={24} className="text-azul" />
              <span className="mt-3 text-base font-extrabold">Minha conta</span>
            </Link>
            <Link
              href="/pescador/viagem"
              className="cartao flex min-h-24 flex-col justify-between p-4 text-tinta transition-transform active:scale-[0.99]"
            >
              <Icone nome="relogio" tamanho={24} className="text-azul" />
              <span className="mt-3 text-base font-extrabold">Viagem</span>
            </Link>
            <Link
              href="/pescador/regras"
              className="cartao flex min-h-24 flex-col justify-between p-4 text-tinta transition-transform active:scale-[0.99]"
            >
              <Icone nome="escudo" tamanho={24} className="text-azul" />
              <span className="mt-3 text-base font-extrabold">Defeso e regras</span>
            </Link>
          </div>
          <Link
            href="/reconhecer"
            className="mt-3 flex min-h-14 items-center justify-center gap-2 rounded-3xl bg-marinho px-4 text-lg font-extrabold text-branco shadow-cartao ring-2 ring-folha transition-transform active:scale-[0.99]"
          >
            <Icone nome="camera" tamanho={24} />
            Reconhecer peixe pela foto
          </Link>
        </section>

        <section aria-labelledby={pedidoId} className="mt-5">
          {destaque ? (
            <div className="degrade-forte rounded-3xl p-5 shadow-cartao">
              <div className="flex items-center justify-between gap-2">
                <h2 id={pedidoId} className="text-base font-bold text-branco">
                  {tituloDestaque}
                </h2>
                <span className="rounded-full bg-marinho/85 px-3 py-1 text-sm font-bold text-branco">
                  {seloDestaque(destaque)}
                </span>
              </div>

              <p className="mt-3 font-titulo text-[1.6rem] font-extrabold leading-tight text-branco">
                {formatarQtd(kgEfetivo(destaque))} kg de {destaque.especie_nome.toLowerCase()}
              </p>
              <p className="mt-1 text-base text-branco">
                {destaque.cliente_nome} · coleta às {horaCurta(destaque.coleta_inicio)}
              </p>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <span className="block text-sm text-branco">Você recebe</span>
                  <span className="font-titulo text-[1.9rem] font-extrabold leading-tight tabular-nums text-branco">
                    {formatarReaisCurto(destaque.valor_pescador)}
                  </span>
                </div>
                <Link
                  href={`/pescador/pedidos/${destaque.id}`}
                  className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-branco px-5 text-base font-bold text-marinho shadow-cartao"
                >
                  Ver pedido
                </Link>
              </div>
            </div>
          ) : (
            <div className="degrade-forte rounded-3xl p-5 shadow-cartao">
              <h2 id={pedidoId} className="text-base font-bold text-branco">
                Pedido de amanhã
              </h2>
              <p className="mt-2 font-titulo text-xl font-extrabold text-branco">
                Nenhum pedido reservado para amanhã ainda
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/pescador/pedidos"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-branco px-5 text-base font-bold text-marinho shadow-cartao"
                >
                  Ver pedidos
                </Link>
                <Link
                  href="/agendar"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-marinho/85 px-4 text-base font-bold text-branco"
                >
                  Abrir vitrine
                </Link>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby={saldoId} className="cartao mt-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id={saldoId} className="text-xl font-extrabold text-tinta">
              Saldo
            </h2>
            <Link
              href="/pescador/conta"
              className="inline-flex min-h-11 items-center px-1 text-base font-bold text-azul"
            >
              Abrir conta
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-fundo p-3.5">
              <span className="block text-sm text-suave">Disponível</span>
              <span className="mt-0.5 block font-titulo text-xl font-extrabold tabular-nums text-tinta">
                {formatarReais(painel.saldo_disponivel)}
              </span>
            </div>
            <div className="rounded-2xl bg-fundo p-3.5">
              <span className="block text-sm text-suave">A receber</span>
              <span className="mt-0.5 block font-titulo text-xl font-extrabold tabular-nums text-folha-forte">
                {formatarReais(painel.saldo_a_receber)}
              </span>
            </div>
          </div>
        </section>
      </div>

      <MenuPescadorDialog
        aberto={menuAberto}
        atualId={painel.produtor.id}
        onEscolher={escolherPescador}
        onFechar={() => setMenuAberto(false)}
      />
    </main>
  );
}
