"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase, mensagemErro } from "@/lib/supabase";
import { CATEGORIAS } from "@/lib/categorias";
import { useAgora } from "@/hooks/useAgora";
import { useLocalizacao } from "@/hooks/useLocalizacao";
import { CartaoOferta } from "@/components/CartaoOferta";
import { Icone, IconeCategoria } from "@/components/Icone";
import { Topo } from "@/components/Topo";
import type { Categoria, OfertaProxima } from "@/lib/tipos";

const Mapa = dynamic(() => import("@/components/Mapa"), {
  ssr: false,
  loading: () => <div className="cartao h-[calc(100dvh-16rem)] min-h-80 animate-pulse" />,
});

/** Distância fixa: escolher "raio em km" é uma decisão a menos para o usuário. */
const RAIO_KM = 50;

export function FeedOfertas() {
  const loc = useLocalizacao();
  const agora = useAgora();
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [modo, setModo] = useState<"lista" | "mapa">("lista");
  const [ofertas, setOfertas] = useState<OfertaProxima[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    if (!loc) return;
    supabase()
      .rpc("ofertas_proximas", { p_lat: loc.lat, p_lng: loc.lng, p_raio_km: RAIO_KM, p_categoria: categoria })
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else {
          setErro(null);
          setOfertas(data as OfertaProxima[]);
        }
      });
  }, [loc, categoria]);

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
    <>
      <Topo />

      <h1 className="text-[1.75rem] font-extrabold leading-tight">
        Direto de <span className="text-terracota-forte">quem produz.</span>
      </h1>
      <p className="mt-1 text-base text-suave">Comida fresca de hoje, mais barata.</p>

      {/* Categorias: todas à vista (sem arrastar para o lado), ícone + nome, 1 toque filtra */}
      <div className="mt-4 grid grid-cols-4 gap-2" role="group" aria-label="Escolha o que procura">
        <BlocoCategoria ativo={categoria === null} onClick={() => setCategoria(null)} rotulo="Tudo">
          <Icone nome="tudo" tamanho={22} />
        </BlocoCategoria>
        {CATEGORIAS.map((c) => (
          <BlocoCategoria key={c.valor} ativo={categoria === c.valor} onClick={() => setCategoria(c.valor)} rotulo={c.rotulo}>
            <IconeCategoria categoria={c.valor} tamanho={22} />
          </BlocoCategoria>
        ))}
      </div>

      <div className="mb-3 mt-5 flex items-center justify-between gap-2">
        {/* Sem GPS não dá para prometer "perto": mostra a cidade */}
        <h2 className="text-xl font-extrabold">{loc && !loc.real ? "À venda em Belém" : "Perto de você"}</h2>
        <button
          type="button"
          onClick={() => setModo(modo === "mapa" ? "lista" : "mapa")}
          className="flex h-11 items-center gap-2 rounded-full bg-superficie px-4 text-sm font-bold text-mata shadow-cartao"
        >
          <Icone nome={modo === "mapa" ? "outros" : "local"} tamanho={18} />
          {modo === "mapa" ? "Ver lista" : "Ver no mapa"}
        </button>
      </div>

      {erro && (
        <div role="alert" className="mb-3 rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={carregar} className="botao-secundario mt-3 min-h-12 border-terracota-escuro text-terracota-escuro">
            Tentar de novo
          </button>
        </div>
      )}

      {ofertas === null ? (
        erro ? null : (
        <ul className="flex flex-col gap-3" aria-busy>
          {[0, 1, 2].map((i) => (
            <li key={i} className="cartao h-32 animate-pulse" />
          ))}
        </ul>
        )
      ) : modo === "mapa" && loc ? (
        <Mapa centro={loc} ofertas={visiveis} />
      ) : visiveis.length === 0 ? (
        <div className="cartao p-8 text-center">
          <p className="text-lg font-bold">Nada à venda agora</p>
          <p className="mt-1 text-base text-suave">Quando alguém colocar algo à venda, aparece aqui sozinho.</p>
          {categoria && (
            <button type="button" onClick={() => setCategoria(null)} className="botao-secundario mt-5">
              Ver tudo
            </button>
          )}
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
    </>
  );
}

function BlocoCategoria({ ativo, onClick, rotulo, children }: { ativo: boolean; onClick: () => void; rotulo: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`flex h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
        ativo ? "bg-mata text-acafrao" : "cartao text-rio"
      }`}
    >
      {children}
      <span className={`text-sm font-bold ${ativo ? "text-creme" : "text-acai"}`}>{rotulo}</span>
    </button>
  );
}
