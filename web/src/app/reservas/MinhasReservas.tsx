"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, mensagemErro } from "@/lib/supabase";
import { useSessao } from "@/hooks/useSessao";
import { formatarQtd, formatarReais, unidadeQtd } from "@/lib/preco";
import { StatusReserva } from "@/components/StatusReserva";
import { FotoOferta } from "@/components/FotoOferta";
import { Topo } from "@/components/Topo";
import { Icone } from "@/components/Icone";
import type { ReservaComOferta } from "@/lib/tipos";

export function MinhasReservas() {
  const { userId, erro: erroSessao } = useSessao();
  const [reservas, setReservas] = useState<ReservaComOferta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    supabase()
      .from("reservas")
      .select("*, ofertas(*, produtores(id, nome, telefone, comunidade))")
      .eq("cliente_id", userId)
      .order("criada_em", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else setReservas(data as ReservaComOferta[]);
      });
  }, [userId]);

  const falha = erro ?? erroSessao;
  // Pedidos em andamento primeiro (pagar / buscar), depois o histórico
  const emAndamento = (r: ReservaComOferta) => (r.status === "pendente" || r.status === "paga" ? 0 : 1);
  const ordenadas = [...(reservas ?? [])].sort((a, b) => emAndamento(a) - emAndamento(b));
  const kgSalvos = (reservas ?? [])
    .filter((r) => r.status !== "cancelada" && ["kg", "litro"].includes(r.ofertas.unidade))
    .reduce((s, r) => s + Number(r.quantidade), 0);

  return (
    <>
      <Topo />
      <h1 className="mt-1 text-[2rem] font-extrabold leading-tight">Meus pedidos</h1>

      {falha && (
        <div role="alert" className="mt-4 rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={() => window.location.reload()} className="botao-secundario mt-3 min-h-12 border-terracota-escuro text-terracota-escuro">
            Tentar de novo
          </button>
        </div>
      )}

      {!falha && reservas === null && <div className="cartao mt-5 h-40 animate-pulse" />}

      {reservas && reservas.length === 0 && (
        <div className="cartao mt-5 p-8 text-center">
          <p className="text-lg font-bold">Você ainda não comprou nada</p>
          <p className="mt-1 text-base text-suave">Veja o que tem de fresco hoje.</p>
          <Link href="/" className="botao-primario mt-5 min-h-14">Ver o que tem hoje</Link>
        </div>
      )}

      {reservas && reservas.length > 0 && (
        <>
          {kgSalvos > 0 && (
            <section className="relative mt-5 overflow-hidden rounded-3xl bg-mata p-5 text-creme">
              <div aria-hidden className="padrao-rio absolute inset-0" />
              <p className="relative text-lg font-semibold leading-snug">
                Você já salvou <strong className="font-titulo text-[1.6rem] font-extrabold text-acafrao">{formatarQtd(kgSalvos)} kg</strong> de comida do lixo.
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
                    <Icone nome="seta" tamanho={22} className="shrink-0 text-mata" />
                  </div>
                  {/* Na hora de buscar, o código já está aqui: sem precisar abrir o pedido */}
                  {r.status === "paga" && (
                    <p className="mt-3 flex items-center justify-between rounded-2xl bg-mata px-4 py-2 text-creme">
                      <span className="text-base font-semibold">Seu código</span>
                      <span className="font-titulo text-2xl font-extrabold tracking-[0.25em] text-acafrao">{r.codigo_retirada}</span>
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
