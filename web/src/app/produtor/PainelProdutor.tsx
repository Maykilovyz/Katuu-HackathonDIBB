"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { useMeuProdutor } from "@/hooks/useMeuProdutor";
import { useAgora } from "@/hooks/useAgora";
import { formatarQtd, formatarReais, porUnidade, precoAtual, unidadeQtd } from "@/lib/preco";
import { Contador } from "@/components/Contador";
import { FotoOferta } from "@/components/FotoOferta";
import { StatusReserva } from "@/components/StatusReserva";
import { Icone } from "@/components/Icone";
import { Topo } from "@/components/Topo";
import { Confirmar } from "@/components/Confirmar";
import { primeiroNome } from "@/lib/nomes";
import { CadastroProdutor } from "./CadastroProdutor";
import type { Oferta, Reserva } from "@/lib/tipos";

type ReservaComProduto = Reserva & { ofertas: Pick<Oferta, "produto" | "unidade"> };

export function PainelProdutor() {
  const { userId, produtor, erro, recarregar } = useMeuProdutor();
  const agora = useAgora();
  const [ofertas, setOfertas] = useState<Oferta[]>([]);
  const [reservas, setReservas] = useState<ReservaComProduto[]>([]);
  const [encerrando, setEncerrando] = useState<Oferta | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(() => {
    if (!produtor) return;
    const sb = supabase();
    Promise.all([
      sb.from("ofertas").select("*").eq("produtor_id", produtor.id).order("expira_em").limit(30),
      sb
        .from("reservas")
        .select("*, ofertas!inner(produto, unidade, produtor_id)")
        .eq("ofertas.produtor_id", produtor.id)
        .order("criada_em", { ascending: false })
        .limit(50),
    ]).then(([o, r]) => {
      setOfertas((o.data as Oferta[]) ?? []);
      setReservas((r.data as ReservaComProduto[]) ?? []);
    });
  }, [produtor]);

  useEffect(carregar, [carregar]);

  // Pedido novo chega sozinho, sem precisar atualizar a tela
  useEffect(() => {
    if (!produtor) return;
    const sb = supabase();
    const canal = sb
      .channel("painel-produtor")
      .on("postgres_changes", { event: "*", schema: "public", table: "reservas" }, carregar)
      .on("postgres_changes", { event: "*", schema: "public", table: "ofertas", filter: `produtor_id=eq.${produtor.id}` }, carregar)
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [produtor, carregar]);

  if (erro) {
    return (
      <p role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
        Não conseguimos carregar agora. Verifique a internet e tente de novo.
      </p>
    );
  }
  if (produtor === undefined || !userId) return <div className="cartao mt-6 h-64 animate-pulse" />;
  if (produtor === null) return <CadastroProdutor userId={userId} onCadastrado={recarregar} />;

  const aVenda = ofertas.filter((o) => agora && new Date(o.expira_em).getTime() > agora && Number(o.quantidade_disponivel) > 0);
  const paraEntregar = reservas.filter((r) => r.status === "pendente" || r.status === "paga");
  const hoje = agora ? new Date(agora).toDateString() : "";
  const vendidoHoje = reservas
    .filter((r) => r.status !== "cancelada" && new Date(r.criada_em).toDateString() === hoje)
    .reduce((s, r) => s + Number(r.total), 0);

  async function pararDeVender(id: string) {
    setOcupado(true);
    await encerrarOferta(id);
    setOcupado(false);
    setEncerrando(null);
    carregar();
  }

  return (
    <div className="flex flex-col gap-4">
      <Topo />
      <h1 className="text-[2rem] font-extrabold leading-tight">Olá, {primeiroNome(produtor.nome)}!</h1>

      {/* Com gente esperando, entregar vem antes de tudo; sem pedidos, o principal é vender */}
      {paraEntregar.length > 0 ? (
        <>
      <section aria-labelledby="entregar">
        <h2 id="entregar" className="mb-2 mt-2 text-xl font-extrabold">Pedidos para entregar</h2>
        {paraEntregar.length === 0 ? (
          <p className="cartao p-5 text-base text-suave">Nenhum pedido agora. Quando alguém comprar, aparece aqui.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {paraEntregar.map((r) => (
              <li key={r.id}>
                <PedidoCard reserva={r} onAtualizado={carregar} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="relative overflow-hidden rounded-3xl bg-marinho p-5 text-branco">
        <div aria-hidden className="faixa-katuu absolute inset-0" />
        <p className="relative text-base font-semibold">Você vendeu hoje</p>
        <p className="relative font-titulo text-[2.6rem] font-extrabold leading-tight tabular-nums text-folha">{formatarReais(vendidoHoje)}</p>
      </section>

      <Link href="/produtor/nova-oferta" className="botao-primario min-h-16 text-lg">
        <Icone nome="maisCirculo" tamanho={24} /> Vender o que sobrou
      </Link>
        </>
      ) : (
        <>
      <section className="relative overflow-hidden rounded-3xl bg-marinho p-5 text-branco">
        <div aria-hidden className="faixa-katuu absolute inset-0" />
        <p className="relative text-base font-semibold">Você vendeu hoje</p>
        <p className="relative font-titulo text-[2.6rem] font-extrabold leading-tight tabular-nums text-folha">{formatarReais(vendidoHoje)}</p>
      </section>

      <Link href="/produtor/nova-oferta" className="botao-primario min-h-16 text-lg">
        <Icone nome="maisCirculo" tamanho={24} /> Vender o que sobrou
      </Link>
      <section aria-labelledby="entregar">
        <h2 id="entregar" className="mb-2 mt-2 text-xl font-extrabold">Pedidos para entregar</h2>
        {paraEntregar.length === 0 ? (
          <p className="cartao p-5 text-base text-suave">Nenhum pedido agora. Quando alguém comprar, aparece aqui.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {paraEntregar.map((r) => (
              <li key={r.id}>
                <PedidoCard reserva={r} onAtualizado={carregar} />
              </li>
            ))}
          </ul>
        )}
      </section>
        </>
      )}

      <section aria-labelledby="avenda">
        <h2 id="avenda" className="mb-2 mt-2 text-xl font-extrabold">À venda agora</h2>
        {aVenda.length === 0 ? (
          <p className="cartao p-5 text-base text-suave">Nada à venda. Toque em “Vender o que sobrou” para começar.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {aVenda.map((o) => (
              <li key={o.id} className="cartao p-4">
                <div className="flex items-center gap-4">
                  <FotoOferta url={o.foto_url} categoria={o.categoria} alt={o.produto} tamanhoIcone={28} className="size-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{o.produto}</p>
                    <p className="text-base text-suave">
                      {agora && formatarReais(precoAtual(o, agora))} {porUnidade(o.unidade)} · tem {formatarQtd(o.quantidade_disponivel)} {unidadeQtd(o.unidade, o.quantidade_disponivel)}
                    </p>
                    <div className="mt-1"><Contador expiraEm={o.expira_em} agora={agora} /></div>
                  </div>
                </div>
                <button type="button" onClick={() => setEncerrando(o)} className="mt-3 min-h-12 w-full rounded-xl bg-fundo text-base font-semibold text-tinta">
                  Acabou, parar de vender
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Confirmar
        aberto={!!encerrando}
        titulo={`Parar de vender ${encerrando?.produto ?? ""}?`}
        texto="Sai da vitrine agora. Quem já comprou continua com o pedido."
        manter="Manter à venda"
        confirmar="Parar de vender"
        ocupado={ocupado}
        onFechar={() => setEncerrando(null)}
        onConfirmar={() => encerrando && pararDeVender(encerrando.id)}
      />

      {/* WhatsApp é o caminho mais familiar para quem produz */}
      <section className="rounded-3xl border-2 border-dashed border-azul p-5">
        <p className="flex items-center gap-2 text-lg font-bold text-azul"><Icone nome="zap" tamanho={22} /> Venda pelo WhatsApp</p>
        <p className="mt-1 text-base">Mande uma mensagem assim para o número da Katuu:</p>
        <p className="mt-2 rounded-xl bg-superficie p-3 font-semibold">tambaqui 10kg 15 reais até 18h</p>
      </section>
    </div>
  );
}

/** Tira a oferta do ar antecipando o prazo para agora. */
function encerrarOferta(id: string) {
  return supabase().from("ofertas").update({ expira_em: new Date(Date.now() + 1000).toISOString() }).eq("id", id);
}

function PedidoCard({ reserva, onAtualizado }: { reserva: ReservaComProduto; onAtualizado: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (codigo.length < 4) return setErro("Digite os 4 números do código que a pessoa mostrar.");
    const { error } = await comTempoLimite(supabase().rpc("confirmar_retirada", { p_reserva_id: reserva.id, p_codigo: codigo })).catch(
      (e: Error) => ({ error: { message: e.message } }),
    );
    if (error) {
      setErro(
        error.message.includes("Código")
          ? "O código não confere. Peça para a pessoa mostrar o código de novo."
          : mensagemErro(error),
      );
    }
    else onAtualizado();
  }

  return (
    <div data-testid="pedido" className="cartao p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-bold">{reserva.cliente_nome}</p>
          <p className="text-base">
            {formatarQtd(reserva.quantidade)} {unidadeQtd(reserva.ofertas.unidade, reserva.quantidade)} de {reserva.ofertas.produto}
          </p>
          {reserva.entrega === "entrega" && <p className="text-base text-suave">Entregar em: {reserva.endereco_entrega}</p>}
        </div>
        <p className="shrink-0 font-titulo text-xl font-extrabold tabular-nums text-azul">{formatarReais(reserva.total)}</p>
      </div>
      <div className="mt-2"><StatusReserva status={reserva.status} /></div>
      <form onSubmit={confirmar} className="mt-3">
        <label htmlFor={`cod-${reserva.id}`} className="text-base font-semibold">Na entrega, digite o código da pessoa:</label>
        <div className="mt-2 flex gap-2">
          <input
            id={`cod-${reserva.id}`}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4));
              setErro(null);
            }}
            placeholder="0000"
            className="campo h-14 w-32 text-center font-titulo text-2xl font-extrabold tracking-[0.3em]"
          />
          <button type="submit" className="h-14 flex-1 rounded-2xl bg-marinho text-base font-bold text-branco">
            Entreguei
          </button>
        </div>
      </form>
      {erro && <p role="alert" className="mt-2 text-base text-miriti-forte">{erro}</p>}
    </div>
  );
}
