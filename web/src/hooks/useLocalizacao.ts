"use client";

import { useEffect, useState } from "react";
import { BELEM } from "@/lib/categorias";

export interface Localizacao {
  lat: number;
  lng: number;
  /** true quando veio do GPS; false quando é o centro de Belém (padrão) */
  real: boolean;
}

function obterLocalizacao(): Promise<Localizacao> {
  return new Promise((ok) => {
    if (!("geolocation" in navigator)) return ok({ ...BELEM, real: false });
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, real: true }),
      () => ok({ ...BELEM, real: false }),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 5 * 60 * 1000 },
    );
  });
}

export function useLocalizacao(): Localizacao | null {
  const [loc, setLoc] = useState<Localizacao | null>(null);
  useEffect(() => {
    obterLocalizacao().then(setLoc);
  }, []);
  return loc;
}
