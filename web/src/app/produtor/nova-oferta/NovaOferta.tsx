"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { enviarFoto } from "@/lib/imagem";
import { formatarReais, porUnidade } from "@/lib/preco";
import { useMeuProdutor } from "@/hooks/useMeuProdutor";
import { useAgora } from "@/hooks/useAgora";
import { lerLocal, gravarLocal } from "@/lib/local";
import { Icone } from "@/components/Icone";
import { ReconhecerPeixe, type ReconhecimentoConfirmado } from "@/components/ReconhecerPeixe";

/** A Katuu vende só peixe inteiro, in natura, no gelo (sem filé, posta, camarão ou açaí). */
const CATEGORIA = "peixe";
const UNIDADES = ["kg", "cambada", "unidade"];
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
  const [fotoRecusada, setFotoRecusada] = useState<string | null>(null);
  const [analisandoFoto, setAnalisandoFoto] = useState(false);
  const [produto, setProduto] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [unidade, setUnidade] = useState("kg");
  const [preco, setPreco] = useState("");
  const [prazoEscolhido, setPrazo] = useState<number | null>(null);
  // "Mais detalhes": opcional, preenchido com o que foi usado da última vez
  const [precoMinimoEditado, setPrecoMinimo] = useState<string | null>(null);
  const [origem, setOrigem] = useState(() => lerLocal("ultima_origem"));
  const [pontoRetirada, setPontoRetirada] = useState(() => lerLocal("ultimo_ponto"));
  const [aceitaEntrega, setAceitaEntrega] = useState(() => lerLocal("aceita_entrega") === "1");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const valor = Number(preco.replace(",", "."));
  const precoMinimo = precoMinimoEditado ?? (valor ? (valor * 0.6).toFixed(2) : "");
  const opcoes = agora ? opcoesPrazo(agora) : [];
  // Padrão: o segundo horário (dá tempo de vender sem ficar tarde demais)
  const prazo = opcoes.find((o) => o.valor === prazoEscolhido)?.valor ?? opcoes[1]?.valor ?? null;

  const aoReconhecer = useCallback((dados: ReconhecimentoConfirmado | null) => {
    if (!dados) {
      setFoto(null);
      return;
    }
    setFoto(dados.arquivo);
    setFotoRecusada(null);
    if (dados.especieChave !== "outra" || dados.especieRotulo !== "Outra espécie") {
      setProduto(dados.especieRotulo);
    }
  }, []);

  const aoRecusarFoto = useCallback((motivo: string | null) => {
    setFotoRecusada(motivo);
    if (motivo) setFoto(null);
  }, []);

  async function publicar(e: React.FormEvent) {
    e.preventDefault();
    if (!produtor || !userId) return;
    setErro(null);
    if (analisandoFoto) return setErro("Aguarde a análise da foto terminar.");
    if (fotoRecusada) return setErro("A foto enviada não parece ser de um peixe. Troque a foto antes de publicar.");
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
          categoria: CATEGORIA,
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

  if (erroPerfil) return <p role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">Não conseguimos carregar agora. Tente de novo.</p>;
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
        <h1 className="text-[1.7rem] font-extrabold leading-tight">Que peixe sobrou hoje?</h1>
      </header>

      <ReconhecerPeixe
        titulo="Foto do peixe"
        subtitulo="Tire foto ou escolha da galeria para identificar a espécie automaticamente."
        onAlterar={aoReconhecer}
        onRecusa={aoRecusarFoto}
        onAnalisando={setAnalisandoFoto}
      />

      <section className="cartao flex flex-col gap-5 p-5">
        <div>
          <label htmlFor="produto" className="text-lg font-bold">O que é?</label>
          <p id="dica-produto" className="text-base text-suave">Só peixe inteiro, fresco e no gelo.</p>
          <input id="produto" required aria-describedby="dica-produto" placeholder="Ex: tambaqui, pescada" value={produto} onChange={(e) => setProduto(e.target.value)} className="campo mt-2 h-14 text-lg" />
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
              Para não sobrar, o preço vai baixando até <strong className="text-tinta">{formatarReais(Number(precoMinimo))}</strong> no fim.
            </p>
          )}
        </div>

        <fieldset>
          <legend className="text-lg font-bold">Até que horas vai vender?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {opcoes.map((o) => (
              <label key={o.valor} className={`flex h-14 cursor-pointer items-center justify-center rounded-2xl text-lg font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${prazo === o.valor ? "bg-marinho text-branco" : "bg-fundo text-tinta"}`}>
                <input type="radio" name="prazo" checked={prazo === o.valor} onChange={() => setPrazo(o.valor)} className="sr-only" />
                {o.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* O cartão inteiro é o alvo de toque (antes só a linha do texto, 28 px) */}
      <details className="cartao group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between rounded-3xl px-5 text-lg font-bold text-marinho">
          Mais detalhes (opcional)
          <Icone nome="seta" tamanho={20} className="transition-transform group-open:rotate-90" />
        </summary>
        <div className="flex flex-col gap-4 px-5 pb-5 pt-1">
          <div>
            <label htmlFor="ponto" className="text-base font-bold">Onde buscar</label>
            <input id="ponto" placeholder="Ex: Ver-o-Peso, banca 12" value={pontoRetirada} onChange={(e) => setPontoRetirada(e.target.value)} className="campo mt-2 h-12" />
          </div>
          <div>
            <label htmlFor="origem" className="text-base font-bold">De onde vem</label>
            <input id="origem" placeholder="Ex: rio Guamá, Ilha do Combu" value={origem} onChange={(e) => setOrigem(e.target.value)} className="campo mt-2 h-12" />
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-fundo p-4">
            <input type="checkbox" checked={aceitaEntrega} onChange={(e) => setAceitaEntrega(e.target.checked)} className="size-6 accent-azul" />
            <span className="text-base">Também faço entrega</span>
          </label>
          <div>
            <label htmlFor="pm" className="text-base font-bold">Preço mais baixo (no fim do prazo)</label>
            <input id="pm" inputMode="decimal" value={precoMinimo} onChange={(e) => setPrecoMinimo(e.target.value.replace(",", "."))} className="campo mt-2 h-12" />
          </div>
        </div>
      </details>

      {erro && <p role="alert" className="rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">{erro}</p>}

      <button type="submit" disabled={enviando || analisandoFoto || Boolean(fotoRecusada)} className="botao-primario mb-2 min-h-16 text-lg">
        {enviando ? "Aguarde…" : analisandoFoto ? "Analisando foto…" : fotoRecusada ? "Troque a foto por um peixe" : "Colocar à venda"}
      </button>
    </form>
  );
}
