"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase, mensagemErro } from "@/lib/supabase";
import { rotuloTipo } from "@/lib/categorias";
import { useAgora } from "@/hooks/useAgora";
import { CartaoOferta } from "@/components/CartaoOferta";
import { Icone } from "@/components/Icone";
import type { Oferta, Produtor } from "@/lib/tipos";

interface Avaliacao {
  id: string;
  nota: number;
  comentario: string | null;
}

export function PerfilProdutor() {
  const { id } = useParams<{ id: string }>();
  const agora = useAgora();
  const [produtor, setProdutor] = useState<Produtor | null>(null);
  const [ofertas, setOfertas] = useState<Oferta[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const sb = supabase();
    Promise.all([
      sb.from("produtores_com_nota").select("*").eq("id", id).maybeSingle(),
      sb.from("ofertas").select("*").eq("produtor_id", id).gt("expira_em", new Date().toISOString()).gt("quantidade_disponivel", 0).order("expira_em"),
      sb.from("avaliacoes").select("id, nota, comentario").eq("produtor_id", id).not("comentario", "is", null).order("criada_em", { ascending: false }).limit(5),
    ])
      .then(([p, o, a]) => {
        setProdutor(p.data as Produtor | null);
        setOfertas((o.data as Oferta[]) ?? []);
        setAvaliacoes((a.data as Avaliacao[]) ?? []);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, [id]);

  if (erro) return <p role="alert" className="m-4 rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">Não conseguimos carregar agora. Tente de novo.</p>;
  if (!produtor) return <div className="cartao m-4 h-72 animate-pulse" />;

  const nota = produtor.total_avaliacoes ? Number(produtor.nota_media).toFixed(1).replace(".", ",") : null;

  return (
    <main className="px-4 pt-4">
      <Link href="/" aria-label="Voltar" className="grid size-12 place-items-center rounded-full bg-superficie shadow-cartao">
        <Icone nome="voltar" tamanho={22} />
      </Link>

      <section className="mt-4 flex items-center gap-4">
        <div aria-hidden className="grid size-20 shrink-0 place-items-center rounded-[1.6rem] bg-mata font-titulo text-3xl font-extrabold text-creme">
          {produtor.nome.charAt(0)}
        </div>
        <div className="min-w-0">
          <h1 className="text-[1.7rem] font-extrabold leading-tight">{produtor.nome}</h1>
          <p className="text-base text-suave">{rotuloTipo(produtor.tipo)} · {produtor.comunidade ?? "Belém"}</p>
          {nota && (
            <p className="mt-1 text-base">
              <span className="text-[#C98A12]" aria-hidden>★ </span>
              <strong>{nota}</strong> <span className="text-suave">({produtor.total_avaliacoes} {produtor.total_avaliacoes === 1 ? "avaliação" : "avaliações"})</span>
            </p>
          )}
        </div>
      </section>
      {produtor.descricao && <p className="mt-4 text-base">{produtor.descricao}</p>}

      <h2 className="mb-3 mt-7 text-xl font-extrabold">À venda agora</h2>
      {ofertas.length === 0 ? (
        <p className="cartao p-5 text-base text-suave">Nada à venda agora. Volte mais tarde.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {ofertas.map((o) => (
            <li key={o.id}><CartaoOferta oferta={o} agora={agora} /></li>
          ))}
        </ul>
      )}

      {avaliacoes.length > 0 && (
        <>
          <h2 className="mb-3 mt-7 text-xl font-extrabold">O que dizem</h2>
          <ul className="flex flex-col gap-3">
            {avaliacoes.map((a) => (
              <li key={a.id} className="cartao p-4 text-base">
                <span className="text-[#C98A12]" aria-label={`${a.nota} de 5 estrelas`}>{"★".repeat(a.nota)}</span>
                <p className="mt-1">{a.comentario}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
