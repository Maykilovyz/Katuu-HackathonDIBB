"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { rotuloDia } from "@/lib/agendamento";
import { gravarLocal, lerLocal } from "@/lib/local";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { useAgora } from "@/hooks/useAgora";
import { Icone, type NomeIcone } from "@/components/Icone";
import { STATUS_PESCADOR, kgEfetivo, type EntradaDia } from "../dados";
import { usePainelPescador } from "../usePescadorDemo";
import { ErroPescador, MarcaDaguaVerOPeso, SeletorPescadorDemo } from "../componentes";

type AtalhoConta = "pix" | "extrato" | "adiantar" | "pagos" | "comprovantes" | "pronaf";

const ATALHOS: { id: AtalhoConta; rotulo: string; icone: NomeIcone; destaque?: boolean }[] = [
  { id: "pix", rotulo: "Pix", icone: "pix", destaque: true },
  { id: "extrato", rotulo: "Extrato", icone: "lista" },
  { id: "adiantar", rotulo: "Adiantar viagem", icone: "adiantar" },
  { id: "pagos", rotulo: "Pedidos pagos", icone: "check" },
  { id: "comprovantes", rotulo: "Comprovantes", icone: "documento" },
  { id: "pronaf", rotulo: "Crédito Pronaf", icone: "casa" },
];

function GraficoEntradas({ entradas }: { entradas: EntradaDia[] }) {
  const gradId = useId();
  const valores = entradas.map((e) => Number(e.total));
  const maximo = Math.max(1, ...valores);
  const temMovimento = valores.some((v) => v > 0);
  const largura = 300;
  const base = 60;
  const topo = 10;

  const pontos = valores.map((v, i) => {
    const x = valores.length > 1 ? (i / (valores.length - 1)) * (largura - 8) + 4 : largura / 2;
    const y = temMovimento ? base - (v / maximo) * (base - topo) : base - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const area =
    pontos.length > 0 ? `4,${base} ${pontos.join(" ")} ${largura - 4},${base}` : `4,${base} ${largura - 4},${base}`;

  return (
    <svg
      viewBox="0 0 300 72"
      aria-hidden
      className="mt-3 h-20 w-full"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#51c257" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#51c257" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <line x1="4" y1={base} x2={largura - 4} y2={base} stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline
        points={pontos.join(" ")}
        fill="none"
        stroke="#51c257"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ContaPescador() {
  const pixInputId = useId();
  const atalhosId = useId();
  const agora = useAgora();
  const { produtorId, painel, erro, carregando, recarregar, escolherPescador } = usePainelPescador();
  const [chaveEditada, setChaveEditada] = useState<{ produtorId: string; valor: string } | null>(null);
  const [avisoPix, setAvisoPix] = useState<{ produtorId: string; texto: string } | null>(null);
  const [aba, setAba] = useState<AtalhoConta | null>(null);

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
        <div className="h-56 animate-pulse rounded-3xl bg-marinho/20" />
        <div className="cartao mt-4 h-14 animate-pulse" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="cartao h-24 animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  const chaveAtual =
    chaveEditada && chaveEditada.produtorId === painel.produtor.id
      ? chaveEditada.valor
      : lerLocal(`katuu_pix_${painel.produtor.id}`);

  const total30Dias = painel.entradas_30_dias.reduce((s, e) => s + Number(e.total), 0);
  const reservasPagas = painel.reservas.filter((r) => r.status === "paga" || r.status === "retirada");
  const reservasAtivas = painel.reservas.filter((r) => r.status !== "cancelada");
  const elegiveisAdiantar = painel.reservas.filter(
    (r) => (r.status === "reservada" || r.status === "conferida") && !r.adiantamento_em,
  );
  const adiantamentos = painel.reservas.filter((r) => r.adiantamento_em && r.adiantamento_valor != null);
  const proximaAReceber = painel.reservas.find((r) => r.status === "reservada" || r.status === "conferida");

  function salvarChavePix(e: React.FormEvent) {
    e.preventDefault();
    if (!painel) return;
    const limpa = chaveAtual.trim();
    if (!limpa) {
      setAvisoPix({
        produtorId: painel.produtor.id,
        texto: "Escreva uma chave Pix, CPF ou telefone para testar.",
      });
      return;
    }
    gravarLocal(`katuu_pix_${painel.produtor.id}`, limpa);
    setAvisoPix({
      produtorId: painel.produtor.id,
      texto: `Chave "${limpa}" salva neste aparelho. Transferências Pix reais estão em breve.`,
    });
  }

  return (
    <main className="pb-6">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-marinho px-4 pb-5 pt-4 text-branco">
        <MarcaDaguaVerOPeso />
        <div className="relative flex items-center justify-between gap-3">
          <Link
            href="/pescador"
            aria-label="Voltar para início"
            className="grid size-11 place-items-center rounded-full bg-branco/15 text-branco hover:bg-branco/25"
          >
            <Icone nome="voltar" tamanho={22} />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-folha/40 bg-marinho-escuro/90 px-3.5 py-1.5 text-sm font-bold text-branco">
            <Icone nome="check" tamanho={16} className="text-folha" />
            Dados de demonstração
          </span>
        </div>

        <p className="relative mt-4 text-sm text-branco/90">Saldo disponível</p>
        <h1 className="relative mt-0.5 font-titulo text-[2.4rem] font-extrabold leading-tight tabular-nums text-branco">
          {formatarReais(painel.saldo_disponivel)}
        </h1>
        <p className="relative mt-1 text-base text-branco/95">
          + {formatarReais(painel.saldo_a_receber)} a receber
          {proximaAReceber ? ` (${rotuloDia(proximaAReceber.dia_coleta, new Date(agora))})` : ""}
        </p>

        <div className="relative">
          <GraficoEntradas entradas={painel.entradas_30_dias} />
          <p className="mt-1 flex items-center justify-between gap-2 text-sm text-branco/90">
            <span>Entradas dos últimos 30 dias</span>
            <span className="font-bold tabular-nums">{formatarReais(total30Dias)}</span>
          </p>
        </div>
      </header>

      <div className="px-4">
        <form onSubmit={salvarChavePix} className="mt-4">
          <label htmlFor={pixInputId} className="block text-base font-bold text-tinta">
            Chave Pix, CPF ou contato
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id={pixInputId}
              type="text"
              placeholder="Ex: (91) 98888-7777 ou CPF"
              value={chaveAtual}
              onChange={(e) => {
                setChaveEditada({ produtorId: painel.produtor.id, valor: e.target.value });
                setAvisoPix(null);
              }}
              className="campo h-12 min-w-0 flex-1 rounded-full bg-superficie px-4 text-base shadow-cartao"
            />
            <button
              type="submit"
              aria-label="Salvar chave Pix de demonstração"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-azul text-branco shadow-cartao hover:bg-azul-escuro"
            >
              <Icone nome="lupa" tamanho={20} />
            </button>
          </div>
          {avisoPix && avisoPix.produtorId === painel.produtor.id && (
            <p role="status" className="mt-2 rounded-2xl bg-azul-claro p-3 text-sm font-semibold text-tinta">
              {avisoPix.texto}
            </p>
          )}
        </form>

        <section aria-labelledby={atalhosId} className="mt-4">
          <h2 id={atalhosId} className="sr-only">Ações da conta</h2>
          <div className="grid grid-cols-3 gap-2">
            {ATALHOS.map((item) => {
              const ativo = aba === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setAba(ativo ? null : item.id)}
                  className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl px-1.5 py-3 text-center text-sm font-bold leading-snug transition-transform active:scale-[0.98] ${
                    item.destaque
                      ? `degrade-forte shadow-cartao ${ativo ? "ring-2 ring-marinho ring-offset-2" : ""}`
                      : `cartao text-tinta ${ativo ? "ring-2 ring-azul" : ""}`
                  }`}
                >
                  <Icone nome={item.icone} tamanho={22} className={item.destaque ? "text-branco" : "text-azul"} />
                  <span>{item.rotulo}</span>
                </button>
              );
            })}
          </div>
        </section>

        {aba === "pix" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-tinta">Pix</h3>
              <span className="rounded-full bg-azul-claro px-3 py-1 text-sm font-bold text-azul">Em breve</span>
            </div>
            <p className="mt-2 text-base text-suave">
              Transferências e recebimentos via Pix real estão em breve. Na demonstração, o pagamento simulado das reservas já entra no saldo disponível.
            </p>
          </section>
        )}

        {aba === "comprovantes" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-tinta">Comprovantes</h3>
              <span className="rounded-full bg-azul-claro px-3 py-1 text-sm font-bold text-azul">Em breve</span>
            </div>
            <p className="mt-2 text-base text-suave">
              Comprovantes individuais de venda e pagamento para baixar ou compartilhar estão em breve.
            </p>
          </section>
        )}

        {aba === "pronaf" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-tinta">Crédito Pronaf</h3>
              <span className="rounded-full bg-azul-claro px-3 py-1 text-sm font-bold text-azul">Em breve</span>
            </div>
            <p className="mt-2 text-base text-suave">
              Linha de crédito rural oficial voltada para custeio e equipamento da pesca artesanal; informações guiadas estarão disponíveis em breve.
            </p>
          </section>
        )}

        {aba === "pagos" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <h3 className="text-lg font-extrabold text-tinta">Pedidos pagos</h3>
            {reservasPagas.length === 0 ? (
              <p className="mt-2 text-base text-suave">Nenhum pedido pago ainda.</p>
            ) : (
              <ul className="mt-3 divide-y divide-borda">
                {reservasPagas.map((r) => (
                  <li key={r.id} className="py-2.5">
                    <Link
                      href={`/pescador/pedidos/${r.id}`}
                      className="flex min-h-11 items-center justify-between gap-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-tinta">
                          {formatarQtd(kgEfetivo(r))} kg de {r.especie_nome.toLowerCase()}
                        </span>
                        <span className="block truncate text-sm text-suave">
                          {r.cliente_nome} · {rotuloDia(r.dia_coleta, new Date(agora))}
                        </span>
                      </span>
                      <span className="shrink-0 font-titulo text-base font-extrabold tabular-nums text-folha-forte">
                        {formatarReais(r.valor_pescador)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {aba === "extrato" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <h3 className="text-lg font-extrabold text-tinta">Extrato (demonstração)</h3>
            {reservasAtivas.length === 0 ? (
              <p className="mt-2 text-base text-suave">Nenhuma entrada ou reserva registrada ainda.</p>
            ) : (
              <ul className="mt-3 divide-y divide-borda">
                {reservasAtivas.map((r) => {
                  const selo = STATUS_PESCADOR[r.status];
                  return (
                    <li key={r.id} className="py-2.5">
                      <Link
                        href={`/pescador/pedidos/${r.id}`}
                        className="flex min-h-11 items-center justify-between gap-3"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-base font-bold text-tinta">
                            {r.especie_nome} · {r.cliente_nome}
                          </span>
                          <span className="block text-sm text-suave">{selo.rotulo}</span>
                        </span>
                        <span className="shrink-0 font-titulo text-base font-extrabold tabular-nums text-tinta">
                          {formatarReais(r.valor_pescador)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {aba === "adiantar" && (
          <section aria-live="polite" className="cartao mt-4 p-4">
            <h3 className="text-lg font-extrabold text-tinta">Adiantar viagem</h3>
            <p className="mt-1 text-sm text-suave">
              Adiantamento simulado (demonstração). Parceiro financeiro a definir.
            </p>
            {elegiveisAdiantar.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {elegiveisAdiantar.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/pescador/pedidos/${r.id}`}
                      className="flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-fundo px-3.5 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-tinta">
                          {formatarQtd(kgEfetivo(r))} kg de {r.especie_nome.toLowerCase()}
                        </span>
                        <span className="block truncate text-sm text-suave">{r.cliente_nome}</span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-azul">Ver pedido</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-base text-suave">
                Nenhum pedido pendente disponível para adiantamento agora.
              </p>
            )}
            {adiantamentos.length > 0 && (
              <p className="mt-3 text-sm font-semibold text-azul">
                {adiantamentos.length}{" "}
                {adiantamentos.length === 1 ? "adiantamento simulado registrado" : "adiantamentos simulados registrados"}.
              </p>
            )}
          </section>
        )}

        <section className="mt-4 rounded-3xl border border-borda bg-marinho-claro/55 p-4 text-sm text-tinta">
          <p>
            <strong>Adiantamento só da viagem.</strong> Até R$ 100 por saída, descontado no Pix da entrega.
          </p>
          <p className="mt-1 text-suave">
            Adiantamento simulado (demonstração). Parceiro financeiro a definir.
          </p>
        </section>
      </div>
    </main>
  );
}
