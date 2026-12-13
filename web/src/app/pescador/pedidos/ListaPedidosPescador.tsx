"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { rotuloDia } from "@/lib/agendamento";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { STATUS_PESCADOR, horaCurta, kgEfetivo, type ReservaPescador } from "../dados";
import { usePainelPescador } from "../usePescadorDemo";
import { ErroPescador, MarcaDaguaVerOPeso, MenuPescadorDialog, SeletorPescadorDemo } from "../componentes";

const ORDEM_ATIVOS = (r: ReservaPescador) => (r.status === "retirada" || r.status === "cancelada" ? 1 : 0);

export function ListaPedidosPescador() {
  const tituloId = useId();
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
        <div className="h-32 animate-pulse rounded-3xl bg-marinho/20" />
        <div className="cartao mt-4 h-28 animate-pulse" />
        <div className="cartao mt-3 h-28 animate-pulse" />
      </main>
    );
  }

  const reservas = [...painel.reservas].sort((a, b) => ORDEM_ATIVOS(a) - ORDEM_ATIVOS(b));
  const ativos = reservas.filter((r) => r.status !== "cancelada" && r.status !== "retirada");

  return (
    <main className="pb-6">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-marinho px-4 pb-5 pt-4 text-branco">
        <MarcaDaguaVerOPeso />
        <div className="relative flex items-center justify-between gap-3">
          <Link
            href="/pescador"
            aria-label="Voltar para início"
            className="grid size-11 place-items-center rounded-full bg-branco/15 text-branco hover:bg-branco/25"
          >
            <Icone nome="voltar" tamanho={22} />
          </Link>
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-branco/15 px-3.5 text-sm font-bold text-branco hover:bg-branco/25"
          >
            Trocar pescador
          </button>
        </div>

        <h1 id={tituloId} className="relative mt-4 text-[1.75rem] font-extrabold leading-tight text-branco">
          Pedidos agendados
        </h1>
        <p className="relative mt-1 text-base text-branco/90">
          {painel.produtor.nome} · {ativos.length} {ativos.length === 1 ? "pedido em andamento" : "pedidos em andamento"}
        </p>
      </header>

      <section aria-labelledby={tituloId} className="mt-5 px-4">
        {reservas.length === 0 ? (
          <div className="cartao p-6 text-center">
            <p className="text-lg font-bold text-tinta">Nenhum pedido agendado ainda</p>
            <p className="mt-1 text-base text-suave">
              Quando alguém reservar o peixe de {painel.produtor.nome} na vitrine, o pedido aparece aqui.
            </p>
            {painel.proximo_agendamento && (
              <div className="mt-4 rounded-2xl bg-fundo p-4 text-left">
                <p className="text-sm font-bold text-azul">Próximo agendamento na vitrine</p>
                <p className="mt-1 text-base font-extrabold text-tinta">
                  {painel.proximo_agendamento.especie_nome} · {formatarQtd(painel.proximo_agendamento.quantidade_prevista_kg)} kg previstos
                </p>
                <p className="text-sm text-suave">
                  Coleta {rotuloDia(painel.proximo_agendamento.dia_coleta, new Date(agora))} às{" "}
                  {horaCurta(painel.proximo_agendamento.coleta_inicio)} · {formatarReais(painel.proximo_agendamento.preco_kg)}/kg
                </p>
              </div>
            )}
            <Link href="/agendar" className="botao-primario mt-5 min-h-14 text-base">
              Abrir vitrine de compras
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {reservas.map((r) => {
              const selo = STATUS_PESCADOR[r.status];
              const dia = rotuloDia(r.dia_coleta, new Date(agora));
              return (
                <li key={r.id}>
                  <Link
                    href={`/pescador/pedidos/${r.id}`}
                    className="cartao block p-4 transition-transform active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3">
                      <FotoOferta
                        url={r.especie_foto_url}
                        categoria="peixe"
                        alt={r.especie_nome}
                        tamanhoIcone={28}
                        className="size-16 shrink-0 self-start rounded-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-extrabold text-tinta">
                          {formatarQtd(kgEfetivo(r))} kg de {r.especie_nome.toLowerCase()}
                        </p>
                        <p className="truncate text-base text-suave">
                          {r.cliente_nome} · {dia} às {horaCurta(r.coleta_inicio)}
                        </p>
                        <p className="mt-0.5 text-base font-bold text-tinta">
                          Você recebe{" "}
                          <span className="font-titulo text-lg font-extrabold tabular-nums text-azul">
                            {formatarReais(r.valor_pescador)}
                          </span>
                        </p>
                      </div>
                      <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${selo.classe}`}>
                        {selo.rotulo}
                      </span>
                      {r.confirmada_pescador_em && r.status !== "cancelada" && (
                        <span className="inline-block rounded-full bg-turquesa-claro px-3 py-1 text-sm font-bold text-turquesa-forte">
                          Confirmado por você
                        </span>
                      )}
                      {r.adiantamento_em && r.adiantamento_valor != null && (
                        <span className="inline-block rounded-full bg-azul-claro px-3 py-1 text-sm font-bold text-azul">
                          Adiantado {formatarReais(r.adiantamento_valor)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <MenuPescadorDialog
        aberto={menuAberto}
        atualId={painel.produtor.id}
        onEscolher={escolherPescador}
        onFechar={() => setMenuAberto(false)}
      />
    </main>
  );
}
