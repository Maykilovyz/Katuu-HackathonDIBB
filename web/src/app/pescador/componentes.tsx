"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { rotuloTipo } from "@/lib/categorias";
import { mensagemErro } from "@/lib/supabase";
import { Icone, type NomeIcone } from "@/components/Icone";
import { LogoKatuu } from "@/components/Logo";
import { listarPescadoresDemo, type ProdutorDemo } from "./dados";

/** Desenho discreto do Ver-o-Peso ao fundo do cabeçalho marinho. */
export function MarcaDaguaVerOPeso() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 120"
      className="pointer-events-none absolute -bottom-2 right-0 h-28 w-52 text-branco/10"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 104V52l14-28 14 28v52 M8 104h204 M50 64h120 M70 64V44l40-18 40 18v20 M170 104V52l14-28 14 28v52" />
      <path d="M68 104V78a12 12 0 0 1 24 0v26 M98 104V78a12 12 0 0 1 24 0v26 M128 104V78a12 12 0 0 1 24 0v26" />
      <path d="M12 114c22-4 44 4 66 0s44-4 66 0 44 4 66 0" />
    </svg>
  );
}

/** Alerta padrão com botão para tentar de novo quando falta internet. */
export function ErroPescador({ erro, onTentar }: { erro: string; onTentar: () => void }) {
  return (
    <div role="alert" className="m-4 rounded-2xl bg-miriti-claro p-4 text-base text-miriti-escuro">
      <p className="font-bold">Não conseguimos carregar agora.</p>
      <p className="mt-1 text-sm">{erro}</p>
      <button
        type="button"
        onClick={onTentar}
        className="botao-secundario mt-3 min-h-12 border-miriti-escuro text-miriti-escuro"
      >
        Tentar de novo
      </button>
    </div>
  );
}

/** Tela de entrada da área do pescador: escolha entre os 5 pescadores do seed. */
export function SeletorPescadorDemo({ onEscolher }: { onEscolher: (id: string) => void }) {
  const tituloId = useId();
  const [lista, setLista] = useState<ProdutorDemo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    listarPescadoresDemo()
      .then((dados) => {
        setLista(dados);
        setErro(null);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return (
    <main className="pb-10">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-marinho px-4 pb-6 pt-4 text-branco">
        <MarcaDaguaVerOPeso />
        <div className="relative flex items-center justify-between gap-3">
          <LogoKatuu fundo="escuro" largura={128} prioridade />
          <span className="rounded-full bg-branco/15 px-3 py-1.5 text-sm font-bold text-branco">
            Demonstração
          </span>
        </div>
        <h1 id={tituloId} className="relative mt-5 text-[1.75rem] font-extrabold leading-tight text-branco">
          Entrar como pescador de demonstração
        </h1>
        <p className="relative mt-2 text-base text-branco/90">
          Escolha um perfil fictício do Ver-o-Peso e das ilhas. A escolha fica salva só neste aparelho.
        </p>
      </header>

      <section aria-labelledby={tituloId} className="mt-5 px-4">
        {erro ? (
          <ErroPescador erro={erro} onTentar={carregar} />
        ) : !lista ? (
          <ul className="flex flex-col gap-3" aria-busy>
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="cartao h-20 animate-pulse" />
            ))}
          </ul>
        ) : lista.length === 0 ? (
          <div className="cartao p-6 text-center">
            <p className="text-lg font-bold text-tinta">Nenhum pescador de demonstração encontrado</p>
            <p className="mt-1 text-base text-suave">Aplique as migrações e os dados de demonstração no banco local.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {lista.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onEscolher(p.id)}
                  className="cartao flex min-h-20 w-full items-center gap-3 p-4 text-left transition-transform active:scale-[0.99]"
                >
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-marinho font-titulo text-xl font-extrabold text-branco"
                  >
                    {p.nome.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-extrabold text-tinta">
                      Entrar como {p.nome}
                    </span>
                    <span className="block truncate text-sm text-suave">
                      {rotuloTipo(p.tipo)} · {p.comunidade ?? "Belém"}
                    </span>
                  </span>
                  <Icone nome="seta" tamanho={22} className="shrink-0 text-marinho" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-col gap-2 text-center">
          <Link
            href="/"
            className="botao-secundario min-h-12 text-base"
          >
            Voltar para a vitrine de compras
          </Link>
        </div>
      </section>
    </main>
  );
}

/** Janela para trocar o pescador de demonstração ou ir para outras áreas do app. */
export function MenuPescadorDialog({
  aberto,
  atualId,
  onEscolher,
  onFechar,
}: {
  aberto: boolean;
  atualId: string;
  onEscolher: (id: string) => void;
  onFechar: () => void;
}) {
  const tituloId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [lista, setLista] = useState<ProdutorDemo[]>([]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    else if (!aberto && d.open) d.close();
  }, [aberto]);

  useEffect(() => {
    if (!aberto || lista.length > 0) return;
    listarPescadoresDemo().then(setLista).catch(() => {});
  }, [aberto, lista.length]);

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      aria-labelledby={tituloId}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-superficie p-5 text-texto shadow-flutuante"
    >
      <h2 id={tituloId} className="text-xl font-extrabold text-tinta">
        Trocar pescador
      </h2>
      <p className="mt-1 text-sm text-suave">Perfis fictícios para demonstração local.</p>

      <ul className="mt-4 flex flex-col gap-2">
        {lista.map((p) => {
          const ativo = p.id === atualId;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onEscolher(p.id);
                  onFechar();
                }}
                className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left text-base font-bold ${
                  ativo ? "border-marinho bg-marinho text-branco" : "border-borda bg-fundo text-tinta"
                }`}
              >
                <span className="truncate">
                  {ativo ? `${p.nome} (ativo)` : `Entrar como ${p.nome}`}
                </span>
                {p.comunidade && (
                  <span className={`shrink-0 text-sm font-normal ${ativo ? "text-branco/90" : "text-suave"}`}>
                    {p.comunidade}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-col gap-2 border-t border-borda pt-4">
        <Link href="/" onClick={onFechar} className="botao-secundario min-h-12 text-base">
          Abrir vitrine do comprador
        </Link>
        <Link href="/produtor" onClick={onFechar} className="botao-secundario min-h-12 text-base">
          Ir para Fecha o Dia
        </Link>
        <button type="button" onClick={onFechar} className="min-h-12 w-full rounded-2xl bg-fundo text-base font-bold text-tinta">
          Fechar menu
        </button>
      </div>
    </dialog>
  );
}

const ITENS_BARRA: { href: string; rotulo: string; icone: NomeIcone; ativo: (p: string) => boolean }[] = [
  { href: "/pescador", rotulo: "Início", icone: "casa", ativo: (p) => p === "/pescador" },
  { href: "/pescador/pedidos", rotulo: "Pedidos", icone: "lista", ativo: (p) => p.startsWith("/pescador/pedidos") },
  { href: "/pescador/conta", rotulo: "Conta", icone: "carteira", ativo: (p) => p.startsWith("/pescador/conta") },
  { href: "/pescador/viagem", rotulo: "Viagem", icone: "relogio", ativo: (p) => p.startsWith("/pescador/viagem") || p.startsWith("/pescador/regras") },
];

/** Telas internas onde o foco é ação única / leitura sem barra inferior. */
const SEM_BARRA_PESCADOR = [/^\/pescador\/pedidos\/[^/]+/, /^\/pescador\/regras(\/|$)/];

/** Barra inferior própria da área do pescador (4 itens: Início, Pedidos, Conta, Viagem). */
export function NavegacaoPescador() {
  const pathname = usePathname();
  if (SEM_BARRA_PESCADOR.some((r) => r.test(pathname))) return null;

  return (
    <nav
      aria-label="Navegação do pescador"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 rounded-[1.75rem] border border-borda bg-superficie p-1.5 shadow-flutuante">
        {ITENS_BARRA.map(({ href, rotulo, icone, ativo }) => {
          const atual = ativo(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={atual ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-3xl px-1 text-sm font-bold transition-colors ${
                  atual ? "bg-turquesa-claro text-marinho" : "text-suave hover:text-tinta"
                }`}
              >
                <Icone nome={icone} tamanho={20} espessura={atual ? 2.2 : 1.8} />
                <span>{rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
