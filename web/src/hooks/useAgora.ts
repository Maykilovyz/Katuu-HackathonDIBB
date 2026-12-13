"use client";

import { useSyncExternalStore } from "react";

/**
 * Relógio compartilhado (um único timer para o app inteiro) usado pelos
 * contadores e pelo preço dinâmico. No servidor retorna null, então a
 * interface só mostra horários depois de carregar no navegador.
 */
const INTERVALO_MS = 5000;
let atual = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const ouvintes = new Set<() => void>();

function inscrever(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  if (!timer) {
    atual = Date.now();
    timer = setInterval(() => {
      atual = Date.now();
      ouvintes.forEach((o) => o());
    }, INTERVALO_MS);
  }
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const lerCliente = () => atual || (atual = Date.now());
const lerServidor = () => null;

export function useAgora(): number | null {
  return useSyncExternalStore(inscrever, lerCliente, lerServidor);
}
