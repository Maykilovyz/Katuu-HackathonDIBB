"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Pergunta antes de uma ação que não tem volta (cancelar pedido, parar de vender).
 * Usa o <dialog> nativo: prende o foco, fecha com Esc/voltar e devolve o foco a quem abriu.
 * O foco começa no botão seguro ("Manter…"), para um toque sem querer não estragar nada.
 */
export function Confirmar({
  aberto,
  titulo,
  texto,
  confirmar,
  manter,
  ocupado = false,
  onConfirmar,
  onFechar,
}: {
  aberto: boolean;
  titulo: string;
  texto?: string;
  confirmar: string;
  manter: string;
  ocupado?: boolean;
  onConfirmar: () => void;
  onFechar: () => void;
}) {
  // Páginas visitadas ficam escondidas no DOM: id fixo apontaria para o diálogo de outra página
  const tituloId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const seguro = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      seguro.current?.focus();
    } else if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      aria-labelledby={tituloId}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-superficie p-6 text-texto shadow-flutuante"
    >
      <h2 id={tituloId} className="text-xl font-extrabold leading-snug">{titulo}</h2>
      {texto && <p className="mt-2 text-base text-suave">{texto}</p>}
      <div className="mt-6 flex flex-col gap-3">
        <button ref={seguro} type="button" onClick={onFechar} className="botao-secundario min-h-14 text-base">
          {manter}
        </button>
        <button type="button" disabled={ocupado} onClick={onConfirmar} className="min-h-14 rounded-2xl bg-miriti-escuro text-base font-bold text-branco">
          {ocupado ? "Aguarde…" : confirmar}
        </button>
      </div>
    </dialog>
  );
}
