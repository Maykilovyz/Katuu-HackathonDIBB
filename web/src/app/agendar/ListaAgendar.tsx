"use client";

import { useId } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAgora } from "@/hooks/useAgora";
import { rotuloDia } from "@/lib/agendamento";
import { CartaoAgendamento } from "@/components/CartaoAgendamento";
import { FileiraEspecies } from "@/components/FileiraEspecies";
import { useAgendamentos, useEspecies } from "@/components/agendados";
import type { AgendamentoComDetalhes } from "@/lib/tipos";

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Lista de peixe agendado, filtrada pela espécie da URL e agrupada por dia de coleta. */
export function ListaAgendar() {
  const uid = useId();
  const router = useRouter();
  const especieId = useSearchParams().get("especie");
  const agora = useAgora();
  const { especies, erro: erroEspecies } = useEspecies();
  const { agendamentos, erro, recarregar } = useAgendamentos();

  // O filtro vive na URL: dá para voltar, recarregar e compartilhar o link
  function escolher(id: string | null) {
    router.replace(id ? `/agendar?especie=${id}` : "/agendar", { scroll: false });
  }

  const filtrados = (agendamentos ?? []).filter((a) => !especieId || a.especie_id === especieId);
  const grupos = new Map<string, AgendamentoComDetalhes[]>();
  for (const a of filtrados) grupos.set(a.dia_coleta, [...(grupos.get(a.dia_coleta) ?? []), a]);
  const nomeEspecie = especies?.find((e) => e.id === especieId)?.nome;

  return (
    <>
      {!erroEspecies && <FileiraEspecies modo="filtro" especies={especies} ativa={especieId} onEscolher={escolher} rotulo="Escolha o peixe" />}

      {erro ? (
        <div role="alert" className="mt-5 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
          <p>Não conseguimos carregar agora. Verifique a internet.</p>
          <button type="button" onClick={recarregar} className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro">
            Tentar de novo
          </button>
        </div>
      ) : agendamentos === null || agora === null ? (
        <ul className="mt-5 flex flex-col gap-3" aria-busy>
          {[0, 1, 2].map((i) => (
            <li key={i} className="cartao h-40 animate-pulse" />
          ))}
        </ul>
      ) : filtrados.length === 0 ? (
        <div className="cartao mt-5 p-6 text-center">
          {especieId ? (
            <>
              <p className="text-lg font-bold">{nomeEspecie ? `Ainda não tem ${nomeEspecie} para reservar` : "Esse peixe não está na lista agora"}</p>
              <p className="mt-1 text-base text-suave">Veja os outros peixes agendados.</p>
              <button type="button" onClick={() => escolher(null)} className="botao-primario mt-5 min-h-14 text-base">
                Ver todos os peixes
              </button>
            </>
          ) : (
            <>
              <p className="text-lg font-bold">Nenhum peixe para reservar agora</p>
              <p className="mt-1 text-base text-suave">Quando um pescador agendar, aparece aqui sozinho.</p>
              <Link href="/#fecha-o-dia" className="botao-secundario mt-5 min-h-14 text-base">
                Ver o Fecha o Dia
              </Link>
            </>
          )}
        </div>
      ) : (
        [...grupos].map(([dia, lista]) => (
          <section key={dia} aria-labelledby={`${uid}-dia-${dia}`} className="mt-6">
            <h2 id={`${uid}-dia-${dia}`} className="mb-3 text-xl font-extrabold">
              {maiuscula(rotuloDia(dia, new Date(agora)))}
            </h2>
            <ul className="flex flex-col gap-3">
              {lista.map((a) => (
                <li key={a.id}>
                  <CartaoAgendamento agendamento={a} agora={agora} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
