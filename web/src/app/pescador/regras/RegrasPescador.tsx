"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { mensagemErro, supabase } from "@/lib/supabase";
import { Icone } from "@/components/Icone";
import type { EspecieRegra } from "../dados";

export function RegrasPescador() {
  const especiesId = useId();
  const [especies, setEspecies] = useState<EspecieRegra[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    supabase()
      .from("especies")
      .select("id, nome, em_defeso, observacao")
      .order("ordem")
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) setErro(mensagemErro(error));
        else setEspecies((data as EspecieRegra[]) ?? []);
      });
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <main className="px-4 pb-10 pt-4">
      <div className="flex items-center gap-3">
        <Link
          href="/pescador/viagem"
          aria-label="Voltar para viagem"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-superficie text-marinho shadow-cartao"
        >
          <Icone nome="voltar" tamanho={22} />
        </Link>
        <h1 className="text-2xl font-extrabold text-tinta">Adepará e legislação</h1>
      </div>

      <p className="mt-3 text-base text-suave">
        Orientações rápidas para venda agendada. As regras oficiais vigentes devem ser sempre conferidas diretamente na Adepará e nos órgãos ambientais.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <section className="cartao p-5">
          <h2 className="text-lg font-extrabold text-tinta">Período de defeso</h2>
          <p className="mt-1 text-base text-suave">
            Durante o defeso, a pesca e a venda da espécie ficam proibidas para proteger a reprodução. Quando uma espécie está marcada em defeso no cadastro, o app bloqueia novas reservas automaticamente.
          </p>
        </section>

        <section className="cartao p-5">
          <h2 className="text-lg font-extrabold text-tinta">Tamanho mínimo de captura</h2>
          <p className="mt-1 text-base text-suave">
            Cada espécie possui regras próprias de tamanho mínimo e época permitida em portaria vigente. O aplicativo não inventa medidas: confira sempre as normas oficiais antes da viagem.
          </p>
        </section>

        <section className="cartao p-5">
          <h2 className="text-lg font-extrabold text-tinta">Só peixe inteiro, in natura, no gelo</h2>
          <p className="mt-1 text-base text-suave">
            A Katuu trabalha apenas com peixe inteiro, in natura e conservado no gelo. Filé e posta são pescado beneficiado e exigem estabelecimento registrado e inspeção sanitária específicos.
          </p>
        </section>

        <section className="rounded-3xl border border-azul/30 bg-azul-claro p-5 text-tinta">
          <div className="flex items-start gap-3">
            <Icone nome="escudo" tamanho={24} className="mt-0.5 shrink-0 text-azul" />
            <div>
              <h2 className="text-lg font-extrabold">Confira sempre na Adepará</h2>
              <p className="mt-1 text-base">
                As regras oficiais de trânsito, inspeção sanitária, defeso e documentos exigidos devem ser conferidas na Adepará (Agência de Defesa Agropecuária do Estado do Pará) antes do desembarque.
              </p>
            </div>
          </div>
        </section>
      </div>

      <section aria-labelledby={especiesId} className="mt-6">
        <h2 id={especiesId} className="text-xl font-extrabold text-tinta">
          Situação das espécies na demonstração
        </h2>
        {erro ? (
          <p role="alert" className="mt-3 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
            Não foi possível carregar as espécies agora.
          </p>
        ) : !especies ? (
          <div className="cartao mt-3 h-28 animate-pulse" />
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {especies.map((e) => (
              <li key={e.id} className="cartao p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold text-tinta">{e.nome}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-bold ${
                      e.em_defeso ? "bg-miriti-claro text-miriti-escuro" : "bg-turquesa-claro text-turquesa-forte"
                    }`}
                  >
                    {e.em_defeso ? "Em defeso" : "Liberada"}
                  </span>
                </div>
                {e.observacao && <p className="mt-1 text-sm text-suave">{e.observacao}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 flex flex-col gap-2">
        <Link href="/pescador" className="botao-primario min-h-14 text-base">
          Voltar para início do pescador
        </Link>
      </div>
    </main>
  );
}
