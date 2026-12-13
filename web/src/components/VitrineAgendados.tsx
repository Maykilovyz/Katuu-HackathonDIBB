"use client";

import { useId } from "react";
import Link from "next/link";
import { useAgora } from "@/hooks/useAgora";
import { disponivelKg, rotuloDia } from "@/lib/agendamento";
import { CartaoAgendamento } from "./CartaoAgendamento";
import { FileiraEspecies } from "./FileiraEspecies";
import { useAgendamentos, useEspecies } from "./agendados";

/** Início: espécies (1 toque filtra) e os primeiros peixes do próximo dia de coleta. */
export function VitrineAgendados() {
  const tituloId = useId();
  const agora = useAgora();
  const { especies, erro: erroEspecies, recarregar: recarregarEspecies } = useEspecies();
  const { agendamentos, erro, recarregar } = useAgendamentos();

  const comPeixe = (agendamentos ?? []).filter((a) => disponivelKg(a) > 0);
  const primeiroDia = comPeixe[0]?.dia_coleta;
  const cartoes = comPeixe.filter((a) => a.dia_coleta === primeiroDia).slice(0, 3);
  const titulo = primeiroDia && agora ? `Para ${rotuloDia(primeiroDia, new Date(agora))}` : "Para amanhã";

  return (
    <>
      {!erroEspecies && <FileiraEspecies modo="link" especies={especies} rotulo="Escolha o peixe" />}

      <section aria-labelledby={tituloId} className="mt-6">
        <h2 id={tituloId} className="mb-3 text-xl font-extrabold">{titulo}</h2>

        {erro ? (
          <div role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
            <p>Não conseguimos carregar agora. Verifique a internet.</p>
            <button
              type="button"
              onClick={() => {
                recarregar();
                recarregarEspecies();
              }}
              className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro"
            >
              Tentar de novo
            </button>
          </div>
        ) : agendamentos === null || agora === null ? (
          <ul className="flex flex-col gap-3" aria-busy>
            {[0, 1].map((i) => (
              <li key={i} className="cartao h-40 animate-pulse" />
            ))}
          </ul>
        ) : cartoes.length === 0 ? (
          <div className="cartao p-6 text-center">
            <p className="text-lg font-bold">Nenhum peixe para reservar agora</p>
            <p className="mt-1 text-base text-suave">Quando um pescador agendar, aparece aqui sozinho.</p>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {cartoes.map((a) => (
                <li key={a.id}>
                  <CartaoAgendamento agendamento={a} agora={agora} />
                </li>
              ))}
            </ul>
            <Link href="/agendar" className="botao-secundario mt-3 min-h-14 text-base">
              Ver todos os peixes para reservar
            </Link>
          </>
        )}
      </section>
    </>
  );
}
