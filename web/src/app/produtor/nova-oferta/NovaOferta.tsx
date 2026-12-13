"use client";

/* eslint-disable @next/next/no-img-element -- prévia local da foto */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { enviarFoto } from "@/lib/imagem";
import { CATEGORIAS } from "@/lib/categorias";
import { formatarReais, porUnidade } from "@/lib/preco";
import { adivinharCategoria } from "@/lib/whatsapp";
import { useMeuProdutor } from "@/hooks/useMeuProdutor";
import { useAgora } from "@/hooks/useAgora";
import { lerLocal, gravarLocal } from "@/lib/local";
import { Icone } from "@/components/Icone";
import type { Categoria } from "@/lib/tipos";

const UNIDADES = ["kg", "litro", "unidade", "maço", "cambada", "saca"];
/** Horários "redondos" que a pessoa usa no dia a dia. */
const HORARIOS = [9, 12, 15, 18, 21];
const HORA_MS = 3600_000;

/** Próximos 4 horários com pelo menos 1h de venda (passa para amanhã à noite). */
function opcoesPrazo(agora: number) {
  const opcoes: { valor: number; rotulo: string }[] = [];
  for (const dia of [0, 1]) {
    for (const h of HORARIOS) {
      const d = new Date(agora);
      d.setDate(d.getDate() + dia);
      d.setHours(h, 0, 0, 0);
      if (d.getTime() - agora >= HORA_MS && opcoes.length < 4) {
        opcoes.push({ valor: d.getTime(), rotulo: `${dia ? "amanhã" : "até"} ${h}h` });
      }
    }
  }
  return opcoes;
}

export function NovaOferta() {
  const router = useRouter();
  const agora = useAgora();
  const { userId, produtor, erro: erroPerfil } = useMeuProdutor();

  const [foto, setFoto] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [produto, setProduto] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [unidade, setUnidade] = useState("kg");
  const [preco, setPreco] = useState("");
  const [prazoEscolhido, setPrazo] = useState<number | null>(null);
  // "Mais detalhes": opcional, preenchido com o que foi usado da última vez
  const [categoriaEscolhida, setCategoria] = useState<Categoria | null>(null);
  const [precoMinimoEditado, setPrecoMinimo] = useState<string | null>(null);
  const [origem, setOrigem] = useState(() => lerLocal("ultima_origem"));
  const [pontoRetirada, setPontoRetirada] = useState(() => lerLocal("ultimo_ponto"));
  const [aceitaEntrega, setAceitaEntrega] = useState(() => lerLocal("aceita_entrega") === "1");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const categoria = categoriaEscolhida ?? adivinharCategoria(produto);
  const valor = Number(preco.replace(",", "."));
  const precoMinimo = precoMinimoEditado ?? (valor ? (valor * 0.6).toFixed(2) : "");
  const opcoes = agora ? opcoesPrazo(agora) : [];
  // Padrão: o segundo horário (dá tempo de vender sem ficar tarde demais)
  const prazo = opcoes.find((o) => o.valor === prazoEscolhido)?.valor ?? opcoes[1]?.valor ?? null;

  function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFoto(f);
    setPrevia(URL.createObjectURL(f));
  }

  async function publicar(e: React.FormEvent) {
    e.preventDefault();
    if (!produtor || !userId) return;
    setErro(null);
    const min = Number(precoMinimo.replace(",", "."));
    const qtd = Number(quantidade.replace(",", "."));
    if (!valor || !qtd) return setErro("Preencha quanto tem e o preço.");
    if (!prazo) return setErro("Escolha até que horas vai vender.");
    if (min > valor) return setErro("O preço mais baixo não pode ser maior que o preço.");
    setEnviando(true);
    try {
      const foto_url = foto ? await enviarFoto(foto, userId) : null;
      const { error } = await comTempoLimite(supabase()
        .from("ofertas")
        .insert({
          produtor_id: produtor.id,
          produto: produto.trim(),
          categoria,
          foto_url,
          unidade,
          quantidade: qtd,
          quantidade_disponivel: qtd,
          preco_inicial: valor,
          preco_minimo: min,
          origem: origem || null,
          colhido_em: new Date().toISOString(),
          ponto_retirada: pontoRetirada || null,
          aceita_entrega: aceitaEntrega,
          expira_em: new Date(prazo).toISOString(),
        }), "A internet está lenta. Veja em “À venda agora” se o produto entrou antes de tentar de novo.");
      if (error) throw error;
      gravarLocal("ultimo_ponto", pontoRetirada);
      gravarLocal("ultima_origem", origem);
      gravarLocal("aceita_entrega", aceitaEntrega ? "1" : "0");
      router.push("/produtor");
    } catch (e) {
      setErro(mensagemErro(e));
      setEnviando(false);
    }
  }

  if (erroPerfil) return <p role="alert" className="rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">Não conseguimos carregar agora. Tente de novo.</p>;
  if (produtor === undefined) return <div className="cartao h-96 animate-pulse" />;
  if (produtor === null) {
    return (
      <div className="cartao p-6 text-center">
        <p className="text-lg font-bold">Primeiro faça seu cadastro.</p>
        <Link href="/produtor" className="botao-primario mt-4 min-h-14">Fazer cadastro</Link>
      </div>
    );
  }

  return (
    <form onSubmit={publicar} className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Link href="/produtor" aria-label="Voltar" className="grid size-12 place-items-center rounded-full bg-superficie shadow-cartao">
          <Icone nome="voltar" tamanho={22} />
        </Link>
        <h1 className="text-[1.7rem] font-extrabold">O que sobrou hoje?</h1>
      </header>

      <label className="cartao relative grid h-44 cursor-pointer place-items-center overflow-hidden text-center">
        {previa ? (
          <img src={previa} alt="Foto do produto" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-lg font-bold text-mata">
            <span className="grid size-16 place-items-center rounded-full bg-mata text-creme"><Icone nome="camera" tamanho={30} /></span>
            Tirar foto
          </span>
        )}
        <input type="file" accept="image/*" capture="environment" onChange={escolherFoto} className="sr-only" />
      </label>

      <section className="cartao flex flex-col gap-5 p-5">
        <div>
          <label htmlFor="produto" className="text-lg font-bold">O que é?</label>
          <input id="produto" required placeholder="Ex: tambaqui, tomate, açaí" value={produto} onChange={(e) => setProduto(e.target.value)} className="campo mt-2 h-14 text-lg" />
        </div>

        <div>
          <label htmlFor="qtd" className="text-lg font-bold">Quanto tem?</label>
          <div className="mt-2 flex gap-2">
            <input id="qtd" required inputMode="decimal" placeholder="10" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className="campo h-14 w-28 text-center text-lg" />
            <label htmlFor="un" className="sr-only">Unidade</label>
            <select id="un" value={unidade} onChange={(e) => setUnidade(e.target.value)} className="campo h-14 flex-1 text-lg">
              {UNIDADES.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="preco" className="text-lg font-bold">Preço {porUnidade(unidade)}</label>
          <div className="relative mt-2">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-suave">R$</span>
            <input id="preco" required inputMode="decimal" placeholder="15,00" value={preco} onChange={(e) => setPreco(e.target.value.replace(",", "."))} className="campo h-14 pl-12 text-lg" />
          </div>
          {valor > 0 && (
            <p className="mt-2 text-base text-suave">
              Para não sobrar, o preço vai baixando até <strong className="text-acai">{formatarReais(Number(precoMinimo))}</strong> no fim.
            </p>
          )}
        </div>

        <fieldset>
          <legend className="text-lg font-bold">Até que horas vai vender?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {opcoes.map((o) => (
              <label key={o.valor} className={`flex h-14 cursor-pointer items-center justify-center rounded-2xl text-lg font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-rio ${prazo === o.valor ? "bg-mata text-creme" : "bg-fundo text-acai"}`}>
                <input type="radio" name="prazo" checked={prazo === o.valor} onChange={() => setPrazo(o.valor)} className="sr-only" />
                {o.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <details className="cartao group p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold text-mata">
          Mais detalhes (opcional)
          <Icone nome="seta" tamanho={20} className="transition-transform group-open:rotate-90" />
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor="ponto" className="text-base font-bold">Onde buscar</label>
            <input id="ponto" placeholder="Ex: Ver-o-Peso, banca 12" value={pontoRetirada} onChange={(e) => setPontoRetirada(e.target.value)} className="campo mt-2 h-12" />
          </div>
          <div>
            <label htmlFor="origem" className="text-base font-bold">De onde vem</label>
            <input id="origem" placeholder="Ex: rio Guamá, Ilha do Combu" value={origem} onChange={(e) => setOrigem(e.target.value)} className="campo mt-2 h-12" />
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-fundo p-4">
            <input type="checkbox" checked={aceitaEntrega} onChange={(e) => setAceitaEntrega(e.target.checked)} className="size-6 accent-[#173F2C]" />
            <span className="text-base">Também faço entrega</span>
          </label>
          <div>
            <label htmlFor="cat" className="text-base font-bold">Tipo de produto</label>
            <select id="cat" value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria)} className="campo mt-2 h-12">
              {CATEGORIAS.map((c) => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pm" className="text-base font-bold">Preço mais baixo (no fim do prazo)</label>
            <input id="pm" inputMode="decimal" value={precoMinimo} onChange={(e) => setPrecoMinimo(e.target.value.replace(",", "."))} className="campo mt-2 h-12" />
          </div>
        </div>
      </details>

      {erro && <p role="alert" className="rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">{erro}</p>}

      <button type="submit" disabled={enviando} className="botao-primario mb-2 min-h-16 text-lg">
        {enviando ? "Aguarde…" : "Colocar à venda"}
      </button>
    </form>
  );
}
