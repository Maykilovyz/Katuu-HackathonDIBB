"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { Icone } from "./Icone";
import { caminhoLote } from "@/lib/lote";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/**
 * Do texto lido no QR, tira o id do lote.
 * Aceita o QR novo (endereço …/reservas/lote/<id>) e o antigo ("KATUU-<código>-<id>").
 */
export function idDoQr(texto: string): string | null {
  const t = texto.trim();
  const lote = t.match(new RegExp(`/reservas/lote/(${UUID.source})`, "i"));
  if (lote) return lote[1].toLowerCase();
  const antigo = t.match(new RegExp(`^KATUU-\\d{4}-(${UUID.source})$`, "i"));
  return antigo ? antigo[1].toLowerCase() : null;
}

/** Lê um QR de uma imagem já desenhada no canvas. */
function lerDoCanvas(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return null;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
}

type Estado = { fase: "camera" } | { fase: "sem-camera"; motivo: string } | { fase: "invalido" };

/**
 * Botão "Ler QR do peixe" (Meus pedidos): abre a câmera, lê o QR do lote e
 * leva aos detalhes do peixe, com o status. Sem câmera (ou sem permissão),
 * dá para escolher uma foto do QR.
 */
export function LerQrLote() {
  const router = useRouter();
  const tituloId = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const foto = useRef<HTMLInputElement>(null);
  const fluxo = useRef<MediaStream | null>(null);
  const quadro = useRef<number | null>(null);
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<Estado>({ fase: "camera" });

  const pararCamera = useCallback(() => {
    if (quadro.current != null) cancelAnimationFrame(quadro.current);
    quadro.current = null;
    fluxo.current?.getTracks().forEach((t) => t.stop());
    fluxo.current = null;
  }, []);

  const fechar = useCallback(() => {
    pararCamera();
    dialogo.current?.close();
    setAberto(false);
  }, [pararCamera]);

  /** Achou um texto: se for de um lote, abre os detalhes; senão avisa e segue lendo. */
  const tratar = useCallback(
    (texto: string) => {
      const id = idDoQr(texto);
      if (!id) {
        setEstado({ fase: "invalido" });
        return false;
      }
      fechar();
      router.push(caminhoLote(id));
      return true;
    },
    [fechar, router],
  );

  // Liga a câmera quando a janela abre e lê quadro a quadro
  useEffect(() => {
    if (!aberto) return;
    let cancelado = false;

    async function ligar() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setEstado({ fase: "sem-camera", motivo: "Este aparelho não deixa usar a câmera aqui." });
        return;
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (cancelado) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        fluxo.current = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        canvas.current ??= document.createElement("canvas");
        let ultimoInvalido = "";
        const passo = () => {
          if (cancelado) return;
          if (v.readyState >= 2 && v.videoWidth) {
            const c = canvas.current!;
            // Lê numa versão menor: mais rápido em celular simples
            const escala = Math.min(1, 640 / v.videoWidth);
            c.width = Math.round(v.videoWidth * escala);
            c.height = Math.round(v.videoHeight * escala);
            c.getContext("2d", { willReadFrequently: true })?.drawImage(v, 0, 0, c.width, c.height);
            const texto = lerDoCanvas(c);
            if (texto && texto !== ultimoInvalido) {
              if (tratar(texto)) return;
              ultimoInvalido = texto;
            }
          }
          quadro.current = requestAnimationFrame(passo);
        };
        quadro.current = requestAnimationFrame(passo);
      } catch {
        if (!cancelado) {
          setEstado({ fase: "sem-camera", motivo: "Não conseguimos abrir a câmera. Libere a câmera ou escolha uma foto do QR." });
        }
      }
    }

    void ligar();
    return () => {
      cancelado = true;
      pararCamera();
    };
  }, [aberto, pararCamera, tratar]);

  function abrir() {
    setEstado({ fase: "camera" });
    setAberto(true);
    dialogo.current?.showModal();
  }

  /** Lê o QR de uma foto escolhida (sem câmera ou no computador). */
  async function lerFoto(arquivo: File | undefined) {
    if (!arquivo) return;
    const bitmap = await createImageBitmap(arquivo).catch(() => null);
    if (!bitmap) return setEstado({ fase: "invalido" });
    const c = (canvas.current ??= document.createElement("canvas"));
    const escala = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    c.width = Math.round(bitmap.width * escala);
    c.height = Math.round(bitmap.height * escala);
    c.getContext("2d", { willReadFrequently: true })?.drawImage(bitmap, 0, 0, c.width, c.height);
    const texto = lerDoCanvas(c);
    if (!texto || !tratar(texto)) setEstado({ fase: "invalido" });
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-marinho px-4 text-base font-bold text-branco shadow-cartao"
      >
        <Icone nome="qr" tamanho={22} />
        Ler QR do peixe
      </button>

      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        onClose={fechar}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-superficie p-5 text-texto shadow-flutuante backdrop:bg-tinta/60"
      >
        <h2 id={tituloId} className="text-xl font-extrabold text-tinta">
          Ler QR do peixe
        </h2>
        <p className="mt-1 text-base text-suave">Aponte a câmera para o QR do lote.</p>

        {estado.fase === "sem-camera" ? (
          <p role="alert" className="mt-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
            {estado.motivo}
          </p>
        ) : (
          <div className="relative mt-4 aspect-square overflow-hidden rounded-2xl bg-tinta">
            <video ref={video} muted playsInline aria-label="Imagem da câmera" className="size-full object-cover" />
            {/* Moldura para mirar */}
            <span aria-hidden className="absolute inset-[18%] rounded-2xl border-4 border-branco/90" />
          </div>
        )}

        {estado.fase === "invalido" && (
          <p role="alert" className="mt-3 rounded-2xl bg-miriti-claro p-3 text-base font-semibold text-miriti-escuro">
            Este QR não é de um peixe da Katuu. Tente o QR do lote.
          </p>
        )}

        <input
          ref={foto}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void lerFoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" onClick={() => foto.current?.click()} className="botao-secundario min-h-12 text-base">
            Escolher foto do QR
          </button>
          <button type="button" onClick={fechar} className="min-h-12 w-full rounded-2xl bg-fundo text-base font-bold text-tinta">
            Fechar
          </button>
        </div>
      </dialog>
    </>
  );
}
