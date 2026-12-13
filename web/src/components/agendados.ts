"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, mensagemErro } from "@/lib/supabase";
import { valoresEstimados } from "@/lib/agendamento";
import type { AgendamentoComDetalhes, Especie } from "@/lib/tipos";

/** Mesmo select do contrato de dados (tipos AgendamentoComDetalhes). */
export const SELECT_AGENDAMENTO = "*, especies(*), produtores(id,nome,comunidade,telefone), rotas(*)";
/** Mesmo select do contrato de dados (tipos ReservaAgendadaComDetalhes). */
export const SELECT_RESERVA_AGENDADA = "*, agendamentos(*, especies(*), produtores(id,nome,comunidade,telefone), rotas(*))";

/** "AAAA-MM-DD" de hoje pelo relógio de Belém (en-CA formata assim). */
export function hojeEmBelem(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Belem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** Link quebrado (id que não é uuid): nem pergunta ao banco. */
export const ehUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** O que o comprador paga por 1 kg (preço do pescador + 10% da Katuu). */
export function precoKgComprador(precoKg: number): number {
  return valoresEstimados({ quantidadeKg: 1, precoKg }).total;
}

/** Canais do Realtime precisam de nome único (a mesma tela pode montar duas vezes). */
let contadorCanal = 0;
export function nomeCanal(base: string): string {
  contadorCanal += 1;
  return `${base}-${contadorCanal}`;
}

/** Espécies à venda (as que estão no defeso não aparecem). */
export function useEspecies() {
  const [especies, setEspecies] = useState<Especie[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    supabase()
      .from("especies")
      .select("*")
      .order("ordem")
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else {
          setErro(null);
          setEspecies((data as Especie[]).filter((e) => !e.em_defeso));
        }
      });
  }, []);

  useEffect(carregar, [carregar]);
  return { especies, erro, recarregar: carregar };
}

/** Ordem da vitrine: dia da coleta, espécie, hora da coleta, pescador. */
function ordenar(a: AgendamentoComDetalhes, b: AgendamentoComDetalhes): number {
  return (
    a.dia_coleta.localeCompare(b.dia_coleta) ||
    (a.especies?.ordem ?? 0) - (b.especies?.ordem ?? 0) ||
    a.coleta_inicio.localeCompare(b.coleta_inicio) ||
    (a.produtores?.nome ?? "").localeCompare(b.produtores?.nome ?? "")
  );
}

/**
 * Peixe agendado aberto, de hoje em diante (hora de Belém), já sem espécie em defeso.
 * Atualiza sozinho pelo Realtime (nova reserva muda o "Restam X kg").
 */
export function useAgendamentos() {
  const [agendamentos, setAgendamentos] = useState<AgendamentoComDetalhes[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    supabase()
      .from("agendamentos")
      .select(SELECT_AGENDAMENTO)
      .eq("status", "aberto")
      .gte("dia_coleta", hojeEmBelem())
      .order("dia_coleta")
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else {
          setErro(null);
          setAgendamentos((data as AgendamentoComDetalhes[]).filter((a) => a.especies && !a.especies.em_defeso).sort(ordenar));
        }
      });
  }, []);

  useEffect(carregar, [carregar]);

  useEffect(() => {
    const sb = supabase();
    const canal = sb
      .channel(nomeCanal("vitrine-agendamentos"))
      .on("postgres_changes", { event: "*", schema: "public", table: "agendamentos" }, () => carregar())
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [carregar]);

  return { agendamentos, erro, recarregar: carregar };
}
