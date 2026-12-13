"use client";

import { useCallback, useEffect, useId, useState } from "react";
import dynamic from "next/dynamic";
import { supabase, mensagemErro } from "@/lib/supabase";
import { useAgora } from "@/hooks/useAgora";
import { useLocalizacao } from "@/hooks/useLocalizacao";
import { CartaoOferta } from "@/components/CartaoOferta";
import { Icone } from "@/components/Icone";
import type { OfertaProxima } from "@/lib/tipos";

const Mapa = dynamic(() => import("@/components/Mapa"), {
  ssr: false,
  loading: () => <div className="cartao h-[calc(100dvh-16rem)] min-h-80 animate-pulse" />,
});

/** Distância fixa: escolher "raio em km" é uma decisão a menos para o usuário. */
const RAIO_KM = 50;

/**
 * Fecha o Dia: o peixe que sobrou hoje, com o preço baixando até acabar.
 * Seção secundária do início (a venda principal é o peixe agendado).
 */
export function FeedOfertas() {
  const tituloId = useId();
  const loc = useLocalizacao();
  const agora = useAgora();
  const [modo, setModo] = useState<"lista" | "mapa">("lista");
  const [ofertas, setOfertas] = useState<OfertaProxima[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    if (!loc) return;
    supabase()
      .rpc("ofertas_proximas", { p_lat: loc.lat, p_lng: loc.lng, p_raio_km: RAIO_KM, p_categoria: "peixe" })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else {
          setErro(null);
          setOfertas(data as OfertaProxima[]);
        }
      });
  }, [loc]);

  useEffect(carregar, [carregar]);

  // Tempo real: nova oferta publicada (app ou WhatsApp) ou estoque alterado
  useEffect(() => {
    const canal = supabase()
      .channel("feed-ofertas")
      .on("postgres_changes", { event: "*", schema: "public", table: "ofertas" }, () => carregar())
      .subscribe();
    return () => {
      supabase().removeChannel(canal);
    };
  }, [carregar]);

  // Remove da tela as ofertas que venceram enquanto a pessoa olha
  const visiveis = (ofertas ?? []).filter((o) => !agora || new Date(o.expira_em).getTime() > agora);

  return (
    <section id="fecha-o-dia" aria-labelledby={tituloId} className="mt-10">
      <div className="flex items-center justify-between gap-2">
        <h2 id={tituloId} className="text-xl font-extrabold">Fecha o Dia</h2>
        <button
          type="button"
          onClick={() => setModo(modo === "mapa" ? "lista" : "mapa")}
          className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-superficie px-4 text-sm font-bold text-marinho shadow-cartao"
        >
          <Icone nome={modo === "mapa" ? "lista" : "local"} tamanho={18} />
          {modo === "mapa" ? "Ver lista" : "Ver no mapa"}
        </button>
      </div>
      <p className="mb-3 text-base text-suave">Peixe de hoje, preço baixando até acabar.</p>

      {erro && (
        <div role="alert" className="mb-3 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={carregar} className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro">
            Tentar de novo
          </button>
        </div>
      )}

      {ofertas === null ? (
        erro ? null : (
          <ul className="flex flex-col gap-3" aria-busy>
            {[0, 1].map((i) => (
              <li key={i} className="cartao h-32 animate-pulse" />
            ))}
          </ul>
        )
      ) : modo === "mapa" && loc ? (
        <Mapa centro={loc} ofertas={visiveis} />
      ) : visiveis.length === 0 ? (
        <div className="cartao p-6 text-center">
          <p className="text-lg font-bold">Nada no Fecha o Dia agora</p>
          <p className="mt-1 text-base text-suave">Quando sobrar peixe hoje, aparece aqui sozinho.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visiveis.map((o) => (
            <li key={o.id}>
              <CartaoOferta oferta={o} agora={agora} distanciaKm={loc?.real ? Number(o.distancia_km) : undefined} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
