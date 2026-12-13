"use client";

/* eslint-disable @next/next/no-img-element -- QR gerado localmente em data URL */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { supabase, mensagemErro } from "@/lib/supabase";
import { formatarJanela, pesoEstimadoTexto, rotuloDia } from "@/lib/agendamento";
import { formatarQtd } from "@/lib/preco";
import { enderecoLote, type LotePublico } from "@/lib/lote";
import { ehUuid } from "@/components/agendados";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { LinhaDoTempo } from "@/components/LinhaDoTempo";
import { StatusPedido } from "@/components/StatusPedido";
import { Icone } from "@/components/Icone";

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Belem",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** Uma linha "rótulo: valor" da ficha do peixe. */
function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-base text-suave">{rotulo}</dt>
      <dd className="text-right text-base font-bold text-tinta">{children}</dd>
    </div>
  );
}

/**
 * Detalhes do peixe de um pedido agendado (Meus pedidos → Ver detalhes do peixe).
 * É a mesma página que abre ao ler o QR do lote: mostra o andamento e tudo
 * sobre o peixe, sem dados de quem comprou (função lote_publico no banco).
 */
export function DetalheLote() {
  const { id } = useParams<{ id: string }>();
  const agora = useAgora();
  const [lote, setLote] = useState<LotePublico | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  const carregar = useCallback(() => {
    if (!ehUuid(id)) return;
    supabase()
      .rpc("lote_publico", { p_reserva_id: id })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else {
          setErro(null);
          setLote((data as LotePublico | null) ?? null);
        }
      });
  }, [id]);

  // Carrega e atualiza o andamento de tempos em tempos (quem lê o QR não tem login)
  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 20_000);
    return () => clearInterval(t);
  }, [carregar]);

  useEffect(() => {
    if (!ehUuid(id)) return;
    QRCode.toDataURL(enderecoLote(id), { margin: 1, width: 240, color: { dark: "#06304f" } }).then(setQr);
  }, [id]);

  const voltar = (
    <Link href="/reservas" className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-marinho">
      <Icone nome="voltar" tamanho={20} /> Meus pedidos
    </Link>
  );

  if (erro) {
    return (
      <main className="px-4 pt-3">
        {voltar}
        <div role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p className="font-bold">Não conseguimos carregar agora.</p>
          <button type="button" onClick={carregar} className="botao-secundario mt-3 min-h-12">
            Tentar de novo
          </button>
        </div>
      </main>
    );
  }

  if (!ehUuid(id) || lote === null) {
    return (
      <main className="px-4 pt-3">
        {voltar}
        <div className="cartao mt-4 p-6 text-center">
          <p className="text-lg font-bold">Lote não encontrado</p>
          <Link href="/reservas" className="botao-primario mt-4 min-h-14">
            Ver meus pedidos
          </Link>
        </div>
      </main>
    );
  }

  if (lote === undefined || agora === null) {
    return <div className="cartao m-4 h-96 animate-pulse" />;
  }

  const e = lote.especie;
  const conferido = lote.peso_real_kg != null;
  const dia = rotuloDia(lote.dia_coleta, new Date(agora));
  const janela = formatarJanela(lote.coleta_inicio, lote.coleta_fim);
  const pesoPeixe = pesoEstimadoTexto(e);
  const cancelado = lote.status === "cancelada";

  return (
    <main className="px-4 pt-3">
      {voltar}

      {/* Cabeçalho: foto da espécie, nome e andamento */}
      <FotoOferta
        url={e.foto_url}
        categoria="peixe"
        alt={e.nome}
        tamanhoIcone={44}
        mostrarSelo
        className="mt-2 h-44 w-full rounded-3xl"
      />
      <section className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-bold text-azul">Detalhes do peixe</p>
          <h1 className="text-[1.7rem] font-extrabold leading-tight">{e.nome}</h1>
        </div>
        <StatusPedido status={lote.status} />
      </section>

      {!cancelado && <LinhaDoTempo status={lote.status} entrega={lote.entrega} />}

      {/* QR do lote: quem ler com a câmera abre esta mesma página */}
      {!cancelado && (
        <section className="relative mt-3 overflow-hidden rounded-3xl bg-marinho p-5 text-center text-branco">
          <div aria-hidden className="faixa-katuu absolute inset-0" />
          <p className="relative text-lg font-extrabold">QR do lote</p>
          <p className="relative text-base text-branco/90">Mostre para quem entregar ou receber o peixe.</p>
          {qr ? (
            <img src={qr} alt={`QR Code do lote de ${e.nome}`} className="relative mx-auto mt-4 size-44 rounded-2xl" />
          ) : (
            <div className="relative mx-auto mt-4 size-44 rounded-2xl bg-marinho-escuro" />
          )}
        </section>
      )}

      {/* Ficha do peixe */}
      <section aria-labelledby="ficha-peixe" className="cartao mt-3 px-5 py-2">
        <h2 id="ficha-peixe" className="pt-3 text-xl font-extrabold">
          Sobre o peixe
        </h2>
        <dl className="divide-y divide-borda">
          <Linha rotulo="Espécie">{e.nome}</Linha>
          <Linha rotulo="Como vem">Inteiro, in natura, no gelo</Linha>
          <Linha rotulo={conferido ? "Peso conferido" : "Peso reservado"}>
            {formatarQtd(conferido ? Number(lote.peso_real_kg) : Number(lote.quantidade_kg))} kg
            {conferido ? "" : " (estimado)"}
          </Linha>
          {pesoPeixe && <Linha rotulo="Cada peixe">{pesoPeixe}</Linha>}
          <Linha rotulo="Defeso">
            {e.em_defeso ? (
              <span className="text-miriti-escuro">Em defeso</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-folha-forte">
                <Icone nome="check" tamanho={18} espessura={2.5} /> Fora do defeso
              </span>
            )}
          </Linha>
          {lote.origem && <Linha rotulo="Pescado em">{lote.origem}</Linha>}
          <Linha rotulo="Pescador">
            <Link href={`/produtor/${lote.pescador.id}`} className="inline-flex min-h-11 items-center text-azul underline underline-offset-4">
              {lote.pescador.nome}
            </Link>
            {lote.pescador.comunidade && (
              <span className="block text-sm font-normal text-suave">{lote.pescador.comunidade}</span>
            )}
          </Linha>
        </dl>
      </section>

      {/* Coleta e entrega */}
      <section aria-labelledby="ficha-entrega" className="cartao mt-3 px-5 py-2">
        <h2 id="ficha-entrega" className="pt-3 text-xl font-extrabold">
          Coleta e entrega
        </h2>
        <dl className="divide-y divide-borda">
          <Linha rotulo="Coleta">
            {dia.charAt(0).toUpperCase() + dia.slice(1)}, {janela}
          </Linha>
          <Linha rotulo="Onde">{lote.ponto_retirada}</Linha>
          <Linha rotulo="Entrega">
            {lote.entrega === "entrega" ? `${lote.rota?.nome ?? "Rota de entrega"}${lote.rota ? `, ${lote.rota.janela_entrega}` : ""}` : "Retirada no ponto"}
          </Linha>
          {lote.conferida_em && <Linha rotulo="Conferido em">{dataHora.format(new Date(lote.conferida_em))}</Linha>}
          {lote.paga_em && <Linha rotulo="Pago em">{dataHora.format(new Date(lote.paga_em))}</Linha>}
        </dl>
      </section>
    </main>
  );
}
