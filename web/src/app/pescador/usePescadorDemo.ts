"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { gravarLocal, lerLocal } from "@/lib/local";
import { mensagemErro, supabase } from "@/lib/supabase";
import { nomeCanal } from "@/components/agendados";
import { carregarPainelPescador, ehDemoPescadorId, type PainelPescador } from "./dados";

const CHAVE_PESCADOR_DEMO = "katuu_pescador_demo_id";

const ouvintes = new Set<() => void>();

function inscrever(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarStorage = (e: StorageEvent) => {
    if (e.key === CHAVE_PESCADOR_DEMO) ouvinte();
  };
  window.addEventListener("storage", aoMudarStorage);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarStorage);
  };
}

function lerCliente(): string | null {
  const salvo = lerLocal(CHAVE_PESCADOR_DEMO);
  return ehDemoPescadorId(salvo) ? salvo : null;
}

const lerServidor = (): string | null | undefined => undefined;

function notificar() {
  ouvintes.forEach((fn) => fn());
}

/**
 * Pescador de demonstração escolhido neste aparelho.
 * Retorna `undefined` durante SSR/hidratação, `null` se ninguém foi escolhido ainda,
 * ou o UUID do pescador salvo no aparelho.
 */
export function usePescadorDemo() {
  const produtorId = useSyncExternalStore(inscrever, lerCliente, lerServidor);

  const escolherPescador = useCallback((id: string) => {
    if (!ehDemoPescadorId(id)) return;
    gravarLocal(CHAVE_PESCADOR_DEMO, id);
    notificar();
  }, []);

  const limparPescador = useCallback(() => {
    try {
      localStorage.removeItem(CHAVE_PESCADOR_DEMO);
    } catch {}
    notificar();
  }, []);

  return {
    produtorId,
    carregandoSelecao: produtorId === undefined,
    escolherPescador,
    limparPescador,
  };
}

/** Carrega os dados do painel do pescador selecionado e atualiza ao vivo. */
export function usePainelPescador() {
  const { produtorId, carregandoSelecao, escolherPescador, limparPescador } = usePescadorDemo();
  const [painel, setPainel] = useState<PainelPescador | null>(null);
  const [erro, setErro] = useState<{ produtorId: string; mensagem: string } | null>(null);

  const recarregar = useCallback(async () => {
    if (!produtorId) return;
    try {
      const dados = await carregarPainelPescador(produtorId);
      setPainel(dados);
      setErro(null);
    } catch (e) {
      setErro({ produtorId, mensagem: mensagemErro(e) });
    }
  }, [produtorId]);

  useEffect(() => {
    if (!produtorId) return;
    let ativo = true;
    carregarPainelPescador(produtorId)
      .then((dados) => {
        if (!ativo) return;
        setPainel(dados);
        setErro(null);
      })
      .catch((e) => {
        if (!ativo) return;
        setErro({ produtorId, mensagem: mensagemErro(e) });
      });
    return () => {
      ativo = false;
    };
  }, [produtorId]);

  useEffect(() => {
    if (!produtorId) return;
    const sb = supabase();
    const canal = sb
      .channel(nomeCanal(`pescador-${produtorId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agendamentos", filter: `produtor_id=eq.${produtorId}` },
        () => {
          recarregar();
        },
      )
      .subscribe();

    const aoFocar = () => {
      recarregar();
    };
    window.addEventListener("focus", aoFocar);
    return () => {
      sb.removeChannel(canal);
      window.removeEventListener("focus", aoFocar);
    };
  }, [produtorId, recarregar]);

  const painelAtual = produtorId && painel?.produtor.id === produtorId ? painel : null;
  const erroAtual = produtorId && erro?.produtorId === produtorId ? erro.mensagem : null;
  const carregando = carregandoSelecao || (!!produtorId && !painelAtual && !erroAtual);

  return {
    produtorId,
    painel: painelAtual,
    erro: erroAtual,
    carregando,
    recarregar,
    escolherPescador,
    limparPescador,
  };
}
