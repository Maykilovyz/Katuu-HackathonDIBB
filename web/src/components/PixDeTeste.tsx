"use client";

/* eslint-disable @next/next/no-img-element -- QR gerado localmente em data URL */
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { gerarPixCopiaECola } from "@/lib/pix";
import { Icone } from "./Icone";

/**
 * Pix de teste (mesmo fluxo do pedido do Fecha o Dia): no celular a pessoa não
 * consegue ler o QR da própria tela, então o principal é copiar o código;
 * o QR fica para pagar de outro aparelho. Nada é cobrado.
 */
export function PixDeTeste({ valor, txid, recebedor, ocupado, onPaguei }: { valor: number; txid: string; recebedor: string; ocupado: boolean; onPaguei: () => void }) {
  const pix = useMemo(
    () => gerarPixCopiaECola({ chave: "pix-demo@katuu.app", nome: recebedor, cidade: "Belem", valor: Number(valor), txid }),
    [valor, txid, recebedor],
  );
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [semCopiar, setSemCopiar] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(pix, { margin: 1, width: 240, color: { dark: "#06304f" } }).then(setQr);
  }, [pix]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pix);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setSemCopiar(true);
    }
  }

  return (
    <>
      <p className="mt-3 text-base">
        Copie o código e cole no app do seu banco, em <strong>Pix Copia e Cola</strong>.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <button type="button" onClick={copiar} className="botao-primario min-h-14 text-lg">
          {copiado ? (
            <>
              <Icone nome="check" tamanho={22} /> Código copiado
            </>
          ) : (
            "Copiar código do Pix"
          )}
        </button>
        {semCopiar && (
          <p role="status" className="break-all rounded-2xl bg-fundo p-3 text-sm text-tinta">
            Não deu para copiar sozinho. Toque e segure no código para copiar: {pix}
          </p>
        )}
        <button type="button" disabled={ocupado} onClick={onPaguei} className="botao-secundario min-h-14 text-base">
          {ocupado ? "Aguarde…" : "Já paguei"}
        </button>
      </div>
      <details className="group mt-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-base font-semibold text-azul">
          Pagar com outro celular (QR Code)
          <Icone nome="seta" tamanho={18} className="transition-transform group-open:rotate-90" />
        </summary>
        {qr ? <img src={qr} alt="QR Code do Pix" className="mx-auto my-3 size-56 rounded-2xl" /> : <div className="mx-auto my-3 size-56 rounded-2xl bg-fundo" />}
      </details>
      <p className="mt-1 text-center text-sm text-suave">Pix de teste: nenhum dinheiro é cobrado.</p>
    </>
  );
}
