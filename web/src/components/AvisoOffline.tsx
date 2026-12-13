"use client";

import { useEffect, useState } from "react";

/** Faixa no topo quando a conexão cai (comum no interior e nas ilhas). */
export function AvisoOffline() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const atualizar = () => setOffline(!navigator.onLine);
    atualizar();
    window.addEventListener("online", atualizar);
    window.addEventListener("offline", atualizar);
    return () => {
      window.removeEventListener("online", atualizar);
      window.removeEventListener("offline", atualizar);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="sticky top-0 z-30 bg-terracota-forte px-4 py-2 text-center text-sm font-semibold text-creme">
      Sem conexão. Mostrando o que já foi carregado.
    </div>
  );
}
