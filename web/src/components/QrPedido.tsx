"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Icone } from "@/components/Icone";
import { caminhoLote, enderecoLote } from "@/lib/lote";

/** Botão "Mostrar QR" no cartão do pedido: abre o QR do lote grande, sem sair da lista. */
export function QrPedido({ id, nome }: { id: string; nome: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState<string | null>(null);
  const tituloId = useId();

  function abrir() {
    if (!qr) QRCode.toDataURL(enderecoLote(id), { margin: 1, width: 320, color: { dark: "#06304f" } }).then(setQr);
    dialogo.current?.showModal();
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-marinho px-4 text-base font-bold text-branco"
      >
        <Icone nome="qr" tamanho={20} />
        Mostrar QR
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-superficie p-5 text-texto shadow-flutuante backdrop:bg-tinta/60"
      >
        <h2 id={tituloId} className="text-xl font-extrabold text-tinta">QR do pedido · {nome}</h2>
        <p className="mt-1 text-base text-suave">Leia com a câmera para ver o status do peixe.</p>
        <div className="mt-4 flex aspect-square items-center justify-center rounded-2xl bg-branco p-3">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR do pedido de ${nome}`} className="size-full" />
          ) : (
            <span className="text-base text-suave">Gerando QR…</span>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Link href={caminhoLote(id)} className="botao-secundario flex min-h-12 items-center justify-center text-base">
            Ver status e detalhes
          </Link>
          <button type="button" onClick={() => dialogo.current?.close()} className="min-h-12 w-full rounded-2xl bg-fundo text-base font-bold text-tinta">
            Fechar
          </button>
        </div>
      </dialog>
    </>
  );
}
