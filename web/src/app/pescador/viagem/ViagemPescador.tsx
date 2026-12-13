"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { gravarLocal, lerLocal } from "@/lib/local";
import { formatarQtd } from "@/lib/preco";
import { useAgora } from "@/hooks/useAgora";
import { Icone } from "@/components/Icone";
import {
  diaSemanaBelem,
  horaCurta,
  localCurto,
  saidaPrevista,
  tempoAteColeta,
} from "../dados";
import { usePainelPescador } from "../usePescadorDemo";
import { ErroPescador, SeletorPescadorDemo } from "../componentes";

const ETAPAS_VIAGEM = ["Saída", "Pesca", "Desembarque", "Pix"] as const;

export function ViagemPescador() {
  const etapasId = useId();
  const avaliacaoId = useId();
  const agora = useAgora();
  const { produtorId, painel, erro, carregando, recarregar, escolherPescador } = usePainelPescador();
  const [etapaEditada, setEtapaEditada] = useState<{ chave: string; valor: number } | null>(null);
  const [notaEditada, setNotaEditada] = useState<{ chave: string; valor: number } | null>(null);

  if (produtorId === null) {
    return <SeletorPescadorDemo onEscolher={escolherPescador} />;
  }

  if (erro && !painel) {
    return (
      <main className="pt-4">
        <ErroPescador erro={erro} onTentar={recarregar} />
      </main>
    );
  }

  if (carregando || !painel || agora === null) {
    return (
      <main className="px-4 pt-4" aria-busy>
        <div className="h-12 w-48 animate-pulse rounded-full bg-borda" />
        <div className="cartao mt-4 h-36 animate-pulse" />
        <div className="mt-4 h-16 animate-pulse rounded-3xl bg-borda" />
        <div className="mt-4 h-24 animate-pulse rounded-3xl bg-marinho/20" />
      </main>
    );
  }

  const proximo = painel.proximo_agendamento;
  const chaveEtapa = `katuu_viagem_etapa_${painel.produtor.id}_${proximo?.id ?? "geral"}`;
  const etapaSalva = Number(lerLocal(chaveEtapa));
  const etapaPadrao = Number.isFinite(etapaSalva) && etapaSalva >= 0 && etapaSalva <= 4 ? etapaSalva : 0;
  const etapaAtual = etapaEditada?.chave === chaveEtapa ? etapaEditada.valor : etapaPadrao;

  function atualizarEtapa(proxima: number) {
    const limitada = Math.max(0, Math.min(4, proxima));
    gravarLocal(chaveEtapa, String(limitada));
    setEtapaEditada({ chave: chaveEtapa, valor: limitada });
  }

  const ultimaEntrega =
    [...painel.reservas]
      .filter((r) => r.status === "paga" || r.status === "retirada")
      .sort((a, b) => (b.paga_em ?? b.criada_em).localeCompare(a.paga_em ?? a.criada_em))[0] ?? null;

  const chaveNota = `katuu_viagem_nota_${painel.produtor.id}_${ultimaEntrega?.id ?? "demo"}`;
  const notaSalva = Number(lerLocal(chaveNota));
  const notaPadrao = Number.isFinite(notaSalva) && notaSalva >= 1 && notaSalva <= 5 ? notaSalva : 0;
  const notaAtual = notaEditada?.chave === chaveNota ? notaEditada.valor : notaPadrao;

  function salvarNota(n: number) {
    gravarLocal(chaveNota, String(n));
    setNotaEditada({ chave: chaveNota, valor: n });
  }

  const tempo = proximo
    ? tempoAteColeta(proximo.dia_coleta, proximo.coleta_inicio, proximo.coleta_fim, agora)
    : null;
  const raio = 46;
  const circunferencia = 2 * Math.PI * raio;
  const deslocamento = tempo ? circunferencia * (1 - tempo.progresso) : circunferencia;
  const kgCombinados = proximo ? Number(proximo.quantidade_reservada_kg) : 0;

  return (
    <main className="px-4 pb-6 pt-4">
      <div className="flex items-center gap-3">
        <Link
          href="/pescador"
          aria-label="Voltar para início"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-superficie text-marinho shadow-cartao"
        >
          <Icone nome="voltar" tamanho={22} />
        </Link>
        <h1 className="text-2xl font-extrabold text-tinta">Viagem de hoje</h1>
      </div>

      {/* Cartão do anel com tempo até a coleta */}
      {proximo && tempo ? (
        <section className="cartao mt-4 flex items-center gap-4 p-4">
          <div className="relative grid size-28 shrink-0 place-items-center">
            <svg viewBox="0 0 112 112" className="size-28 -rotate-90" aria-hidden>
              <circle cx="56" cy="56" r={raio} fill="none" stroke="#dbe3e9" strokeWidth="9" />
              <circle
                cx="56"
                cy="56"
                r={raio}
                fill="none"
                stroke="#0f5cb2"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circunferencia}
                strokeDashoffset={deslocamento}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
              <span className="font-titulo text-xl font-extrabold leading-none tabular-nums text-tinta">
                {tempo.principal}
              </span>
              <span className="mt-1 text-sm leading-tight text-suave">{tempo.legenda}</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-azul">Tempo da viagem</p>
            <h2 className="mt-0.5 text-xl font-extrabold leading-snug text-tinta">
              Desembarque às {horaCurta(proximo.coleta_inicio)} no {localCurto(proximo.ponto_retirada)}
            </h2>
            <p className="mt-1 text-sm text-suave">
              Saída prevista às {saidaPrevista(proximo.coleta_inicio)} · {formatarQtd(kgCombinados)} kg combinados
            </p>
          </div>
        </section>
      ) : (
        <section className="cartao mt-4 p-5">
          <p className="text-base font-bold text-tinta">Nenhuma viagem agendada para os próximos dias.</p>
          <p className="mt-1 text-sm text-suave">Quando houver novo agendamento, o tempo até a coleta aparece aqui.</p>
        </section>
      )}

      {/* Etapas da viagem: Saída -> Pesca -> Desembarque -> Pix */}
      <section aria-labelledby={etapasId} className="cartao mt-4 p-4">
        <h2 id={etapasId} className="sr-only">Etapas da viagem</h2>
        <ol className="grid grid-cols-4 gap-1">
          {ETAPAS_VIAGEM.map((etapa, i) => {
            const concluida = i < etapaAtual;
            const atual = i === etapaAtual;
            return (
              <li
                key={etapa}
                aria-current={atual ? "step" : undefined}
                className="relative flex flex-col items-center text-center"
              >
                {i > 0 && (
                  <span
                    aria-hidden
                    className={`absolute right-1/2 top-[1.125rem] h-1 w-full -translate-y-1/2 ${
                      i <= etapaAtual ? "bg-azul" : "bg-borda"
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 grid size-9 place-items-center rounded-full font-titulo text-base font-extrabold ${
                    concluida
                      ? "bg-folha-forte text-branco"
                      : atual
                        ? "bg-azul text-branco ring-4 ring-azul-claro"
                        : "bg-borda text-suave"
                  }`}
                >
                  {concluida ? <Icone nome="check" tamanho={18} espessura={2.6} /> : i + 1}
                </span>
                <span
                  className={`mt-2 text-sm leading-tight ${
                    atual ? "font-extrabold text-tinta" : concluida ? "font-semibold text-tinta" : "text-suave"
                  }`}
                >
                  {etapa}
                  {atual && <span className="sr-only"> (etapa atual)</span>}
                </span>
              </li>
            );
          })}
        </ol>

        {etapaAtual < 4 ? (
          <button
            type="button"
            onClick={() => atualizarEtapa(etapaAtual + 1)}
            className="botao-primario mt-4 min-h-12 text-base"
          >
            Próxima etapa
          </button>
        ) : (
          <div className="mt-4 text-center">
            <p className="text-sm font-bold text-folha-forte">Etapas concluídas neste aparelho.</p>
            <button
              type="button"
              onClick={() => atualizarEtapa(0)}
              className="botao-secundario mt-2 min-h-12 text-base"
            >
              Reiniciar etapas
            </button>
          </div>
        )}
      </section>

      {/* Adepará e legislação */}
      <Link
        href="/pescador/regras"
        className="mt-4 flex min-h-20 items-center gap-3 rounded-3xl bg-marinho p-5 text-branco shadow-cartao transition-transform active:scale-[0.99]"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-branco/10 text-folha">
          <Icone nome="escudo" tamanho={24} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold leading-snug">Adepará e legislação</span>
          <span className="mt-0.5 block text-sm text-branco/90">
            Defeso, tamanho mínimo e regras do peixe inteiro
          </span>
        </span>
        <Icone nome="seta" tamanho={22} className="shrink-0 text-branco" />
      </Link>

      {/* Avaliação da última entrega */}
      <section aria-labelledby={avaliacaoId} className="cartao mt-4 p-5">
        <h2 id={avaliacaoId} className="text-xl font-extrabold text-tinta">
          Como foi a última entrega?
        </h2>
        <p className="mt-1 text-sm text-suave">
          {ultimaEntrega
            ? `${ultimaEntrega.cliente_nome} · ${diaSemanaBelem(ultimaEntrega.dia_coleta)}`
            : "Nenhuma entrega registrada ainda · avaliação de demonstração"}
        </p>

        <div
          className="mt-3 flex justify-between gap-2"
          role="group"
          aria-label="Avaliar última entrega de 1 a 5 estrelas"
        >
          {[1, 2, 3, 4, 5].map((n) => {
            const marcada = n <= notaAtual;
            return (
              <button
                key={n}
                type="button"
                onClick={() => salvarNota(n)}
                aria-label={`Avaliar com ${n} ${n === 1 ? "estrela" : "estrelas"}`}
                aria-pressed={notaAtual === n}
                className="grid min-h-12 min-w-11 flex-1 place-items-center rounded-2xl bg-fundo transition-colors hover:bg-azul-claro"
              >
                <Icone
                  nome="estrela"
                  tamanho={26}
                  preenchido={marcada}
                  className={marcada ? "text-miriti" : "text-suave"}
                />
              </button>
            );
          })}
        </div>

        {notaAtual > 0 && (
          <p role="status" className="mt-2 text-sm font-semibold text-azul">
            Nota {notaAtual} de 5 salva neste aparelho (demonstração).
          </p>
        )}

        <p className="mt-3 text-sm text-suave">
          A nota vale para os dois lados: o comprador também avalia o lote. Entregas bem avaliadas ajudam a aumentar o limite do adiantamento (demonstração).
        </p>
      </section>
    </main>
  );
}
