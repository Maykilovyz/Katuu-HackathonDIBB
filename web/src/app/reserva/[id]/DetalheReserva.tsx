"use client";

/* eslint-disable @next/next/no-img-element -- QR gerado localmente em data URL */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { supabase, garantirSessao, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { formatarQtd, formatarReais, unidadeQtd } from "@/lib/preco";
import { gerarPixCopiaECola } from "@/lib/pix";
import { StatusReserva } from "@/components/StatusReserva";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { Confirmar } from "@/components/Confirmar";
import { primeiroNome } from "@/lib/nomes";
import type { ReservaComOferta } from "@/lib/tipos";

export function DetalheReserva() {
  const { id } = useParams<{ id: string }>();
  const [reserva, setReserva] = useState<ReservaComOferta | null>(null);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [jaAvaliou, setJaAvaliou] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);

  useEffect(() => {
    const sb = supabase();
    const carregar = async () => {
      await garantirSessao();
      const { data } = await sb
        .from("reservas")
        .select("*, ofertas(*, produtores(id, nome, telefone, comunidade))")
        .eq("id", id)
        .maybeSingle();
      if (!data) return setNaoEncontrada(true);
      setReserva(data as ReservaComOferta);
      const { count } = await sb.from("avaliacoes").select("id", { count: "exact", head: true }).eq("reserva_id", id);
      setJaAvaliou((count ?? 0) > 0);
    };
    carregar();
    // Atualiza sozinho quando quem vende confirma a entrega
    const canal = sb
      .channel(`reserva-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reservas", filter: `id=eq.${id}` }, carregar)
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [id]);

  const pix = useMemo(() => {
    if (!reserva) return null;
    return gerarPixCopiaECola({
      chave: "pix-demo@cirfra.app",
      nome: reserva.ofertas.produtores.nome,
      cidade: "Belem",
      valor: Number(reserva.total),
      txid: reserva.codigo_retirada,
    });
  }, [reserva]);

  useEffect(() => {
    if (pix) QRCode.toDataURL(pix, { margin: 1, width: 240, color: { dark: "#3B2436" } }).then(setQr);
  }, [pix]);

  async function acao(fn: "confirmar_pagamento" | "cancelar_reserva") {
    setOcupado(true);
    setErro(null);
    try {
      const { data, error } = await comTempoLimite(supabase().rpc(fn, { p_reserva_id: id }));
      if (error) throw error;
      setReserva((r) => (r ? { ...r, ...data } : r));
    } catch (e) {
      setErro(mensagemErro(e));
    }
    setOcupado(false);
  }

  if (naoEncontrada) {
    return (
      <main className="p-4">
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold">Pedido não encontrado neste celular.</p>
          <Link href="/reservas" className="botao-primario mt-4">Ver meus pedidos</Link>
        </div>
      </main>
    );
  }
  if (!reserva) return <div className="cartao m-4 h-96 animate-pulse" />;

  const o = reserva.ofertas;
  const aberto = reserva.status === "pendente" || reserva.status === "paga";
  const pago = reserva.status !== "pendente";
  const whatsapp = o.produtores.telefone
    ? `https://wa.me/${o.produtores.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá! Fiz o pedido ${reserva.codigo_retirada} de ${o.produto} pela CirFra.`)}`
    : null;

  return (
    <main className="px-4 pt-4">
      <Link href="/reservas" aria-label="Voltar para meus pedidos" className="grid size-12 place-items-center rounded-full bg-superficie shadow-cartao">
        <Icone nome="voltar" tamanho={22} />
      </Link>

      <section className="cartao mt-4 flex items-center gap-4 p-4">
        <FotoOferta url={o.foto_url} categoria={o.categoria} alt={o.produto} tamanhoIcone={28} className="size-16 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold">{o.produto}</h1>
          <p className="text-base text-suave">
            {formatarQtd(reserva.quantidade)} {unidadeQtd(o.unidade, reserva.quantidade)} ·{" "}
            <strong className="font-titulo text-lg font-extrabold text-acai">{formatarReais(reserva.total)}</strong>
          </p>
          <div className="mt-1"><StatusReserva status={reserva.status} /></div>
        </div>
      </section>

      {aberto && (
        <>
          {/* Passo 1: pagar. No celular a pessoa não consegue ler o QR da própria tela,
              então o principal é copiar o código; o QR fica para pagar de outro aparelho. */}
          <Passo numero={1} titulo={pago ? "Pago" : "Pague com Pix"} feito={pago}>
            {!pago && (
              <>
                <p className="mt-3 text-base">
                  Copie o código e cole no app do seu banco, em <strong>Pix Copia e Cola</strong>.
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!pix) return;
                      await navigator.clipboard.writeText(pix);
                      setCopiado(true);
                      setTimeout(() => setCopiado(false), 2500);
                    }}
                    className="botao-primario min-h-14 text-lg"
                  >
                    {copiado ? <><Icone nome="check" tamanho={22} /> Código copiado</> : "Copiar código do Pix"}
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => acao("confirmar_pagamento")} className="botao-secundario min-h-14 text-base">
                    Já paguei
                  </button>
                </div>
                <details className="group mt-3">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-base font-semibold text-rio">
                    Pagar com outro celular (QR Code)
                    <Icone nome="seta" tamanho={18} className="transition-transform group-open:rotate-90" />
                  </summary>
                  {qr ? <img src={qr} alt="QR Code do Pix" className="mx-auto my-3 size-56 rounded-2xl" /> : <div className="mx-auto my-3 size-56 rounded-2xl bg-fundo" />}
                </details>
                <p className="mt-1 text-center text-sm text-suave">Pix de teste: nenhum dinheiro é cobrado.</p>
              </>
            )}
          </Passo>

          {/* Passo 2: buscar. O código só aparece depois de pagar, para não confundir */}
          <Passo numero={2} titulo={reserva.entrega === "entrega" ? "Receba em casa" : "Vá buscar e mostre o código"} feito={false} bloqueado={!pago}>
            {!pago ? (
              <p className="mt-2 text-base text-suave">Depois de pagar, seu código aparece aqui.</p>
            ) : (
              <>
                <div className="relative mt-3 overflow-hidden rounded-2xl bg-mata p-5 text-center text-creme">
                  <div aria-hidden className="padrao-rio absolute inset-0" />
                  <p className="relative text-base font-semibold">Seu código</p>
                  <p data-testid="codigo-retirada" className="relative font-titulo text-[3rem] font-extrabold leading-tight tracking-[0.3em] text-acafrao">
                    {reserva.codigo_retirada}
                  </p>
                  <p className="relative text-base">Mostre para {primeiroNome(o.produtores.nome)} na hora de pegar.</p>
                </div>
                <p className="mt-3 text-base">
                  <strong>{reserva.entrega === "entrega" ? "Entrega em:" : "Onde buscar:"}</strong>{" "}
                  {reserva.entrega === "entrega" ? reserva.endereco_entrega : o.ponto_retirada ?? "combinar com quem vende"}
                </p>
                {reserva.entrega !== "entrega" && (o.categoria === "peixe" || o.categoria === "camarao") && (
                  <p className="mt-3 rounded-2xl bg-terracota-claro p-4 text-base font-semibold text-terracota-escuro">
                    Leve caixa de isopor com gelo.
                  </p>
                )}
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noreferrer" className="botao-secundario mt-3 min-h-14 text-base">
                    <Icone nome="zap" tamanho={20} /> Falar com {primeiroNome(o.produtores.nome)}
                  </a>
                )}
              </>
            )}
          </Passo>
        </>
      )}

      {reserva.status === "retirada" && (
        <section className="mt-3 flex items-center gap-3 rounded-3xl border-2 border-rio bg-superficie p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-rio text-creme"><Icone nome="check" tamanho={24} /></span>
          <p className="text-lg font-bold text-rio">Entregue. Bom proveito!</p>
        </section>
      )}

      {reserva.status === "retirada" && !jaAvaliou && (
        <Avaliacao reservaId={reserva.id} produtorId={o.produtores.id} nome={o.produtores.nome} onEnviada={() => setJaAvaliou(true)} />
      )}
      {jaAvaliou && <p className="mt-5 text-center text-base text-suave">Obrigado pela avaliação!</p>}

      {erro && <p role="alert" className="mt-4 rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">{erro}</p>}

      {aberto && (
        <>
          <button type="button" onClick={() => setConfirmarCancelar(true)} className="mx-auto my-6 block min-h-11 px-4 text-base text-suave underline">
            Cancelar pedido
          </button>
          <Confirmar
            aberto={confirmarCancelar}
            titulo={`Cancelar o pedido de ${formatarQtd(reserva.quantidade)} ${unidadeQtd(o.unidade, reserva.quantidade)} de ${o.produto}?`}
            texto={pago ? `Você já pagou: combine a devolução com ${primeiroNome(o.produtores.nome)}.` : "O produto volta a ficar à venda para outras pessoas."}
            manter="Manter pedido"
            confirmar="Sim, cancelar"
            ocupado={ocupado}
            onFechar={() => setConfirmarCancelar(false)}
            onConfirmar={async () => {
              await acao("cancelar_reserva");
              setConfirmarCancelar(false);
            }}
          />
        </>
      )}
    </main>
  );
}

function Passo({
  numero,
  titulo,
  feito,
  bloqueado = false,
  children,
}: {
  numero: number;
  titulo: string;
  feito: boolean;
  bloqueado?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={`mt-3 rounded-3xl p-5 ${bloqueado ? "border-2 border-dashed border-borda" : "cartao"}`}>
      <div className="flex items-center gap-3">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-full font-titulo text-lg font-extrabold ${
            feito ? "bg-rio text-creme" : bloqueado ? "bg-borda text-suave" : "bg-mata text-creme"
          }`}
        >
          {feito ? <Icone nome="check" tamanho={18} espessura={2.6} /> : numero}
        </span>
        <h2 className={`text-xl font-extrabold ${feito ? "text-rio" : bloqueado ? "text-suave" : ""}`}>{titulo}</h2>
      </div>
      {children}
    </section>
  );
}

function Avaliacao({ reservaId, produtorId, nome, onEnviada }: { reservaId: string; produtorId: string; nome: string; onEnviada: () => void }) {
  const [nota, setNota] = useState(0);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(n: number) {
    setNota(n);
    const { error } = await supabase().from("avaliacoes").insert({ reserva_id: reservaId, produtor_id: produtorId, nota: n });
    if (error) setErro(mensagemErro(error));
    else onEnviada();
  }

  // Um toque na estrela já envia: sem campo de texto, sem botão extra
  return (
    <section className="cartao mt-3 p-5 text-center">
      <h2 className="text-lg font-extrabold">Gostou de comprar com {primeiroNome(nome)}?</h2>
      <div className="mt-3 flex justify-center gap-1" role="group" aria-label="Dê uma nota de 1 a 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => enviar(n)} aria-label={`${n} estrela${n > 1 ? "s" : ""}`} className="p-1 text-[2.6rem] leading-none">
            <span aria-hidden className={n <= nota ? "text-acafrao" : "text-borda"}>★</span>
          </button>
        ))}
      </div>
      {erro && <p role="alert" className="mt-2 text-base text-terracota-forte">{erro}</p>}
    </section>
  );
}
