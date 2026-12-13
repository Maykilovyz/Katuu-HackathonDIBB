"use client";

import Link from "next/link";
import { LogoKatuu } from "./Logo";
import { Icone } from "./Icone";
import { DesenhoVerOPeso } from "./DesenhoVerOPeso";

/**
 * Primeira tela do app: a pessoa diz se quer comprar ou se é pescador.
 *
 * Aparece antes do Início a cada nova visita (a escolha fica no sessionStorage).
 * Quem decide se ela aparece é o script do <head> em app/layout.tsx, antes do
 * React carregar, para não piscar o Início: ele põe `data-perfil` no <html>
 * quando já houve escolha. O CSS (globals.css, "Escolha inicial") esconde
 * esta tela ou o Início conforme esse atributo.
 *
 * Visual: cabeçalho marinho com o Ver-o-Peso (mesmo desenho do app do
 * pescador) e um painel claro com duas escolhas grandes, cada uma com um ícone.
 */
export const CHAVE_PERFIL = "katuu_perfil";

function guardarEscolha(perfil: "comprador" | "pescador") {
  try {
    sessionStorage.setItem(CHAVE_PERFIL, perfil);
  } catch {
    // Sem sessionStorage (modo privado antigo): só segue em frente.
  }
  document.documentElement.dataset.perfil = perfil;
}

const CARTAO =
  "group flex w-full flex-col overflow-hidden rounded-3xl border border-borda bg-superficie text-left shadow-cartao transition-colors hover:border-azul/40 active:scale-[0.99]";

/** Faixa de cima do cartão: ícone grande sobre ondas. */
function Faixa({ icone, cor }: { icone: "peixe" | "barco"; cor: string }) {
  return (
    <span className={`relative flex h-24 w-full items-center justify-center overflow-hidden ${cor}`}>
      <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-3 h-5 w-full opacity-40">
        <path d="M0 20 q25 -14 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <Icone nome={icone} tamanho={52} espessura={1.6} className="relative -mt-3" />
    </span>
  );
}

/** Linha de baixo do cartão: título, frase curta e a seta. */
function Rodape({ titulo, frase }: { titulo: string; frase: string }) {
  return (
    <span className="flex items-center gap-3 px-5 py-4">
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-extrabold text-tinta">{titulo}</span>
        <span className="block text-base text-suave">{frase}</span>
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-marinho text-branco">
        <Icone nome="seta" tamanho={20} espessura={2.2} />
      </span>
    </span>
  );
}

export function EscolhaPerfil() {
  return (
    <section
      aria-labelledby="escolha-titulo"
      className="escolha-inicial fixed inset-0 z-30 flex flex-col overflow-y-auto bg-fundo"
    >
      {/* Cabeçalho marinho com o Ver-o-Peso */}
      <header className="relative shrink-0 overflow-hidden bg-marinho px-6 pb-12 pt-7 text-branco">
        <DesenhoVerOPeso className="absolute -bottom-1 -right-6 h-[170px] w-[330px] text-branco/20" />
        <div className="relative mx-auto max-w-sm">
          <LogoKatuu fundo="escuro" largura={128} prioridade />
          <h1 id="escolha-titulo" className="mt-6 text-[2rem] font-extrabold leading-tight text-branco">
            Olá! Quem é você?
          </h1>
          <p className="mt-1 text-lg text-branco/90">Toque em uma opção para começar.</p>
        </div>
      </header>

      {/* Painel claro com as duas escolhas */}
      <div className="relative -mt-7 flex flex-1 flex-col rounded-t-[2rem] bg-fundo px-5 pb-6 pt-5">
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              guardarEscolha("comprador");
              window.scrollTo(0, 0);
            }}
            className={CARTAO}
          >
            <Faixa icone="peixe" cor="bg-azul-claro text-azul" />
            <Rodape titulo="Quero comprar" frase="Reserve o peixe de amanhã" />
          </button>

          <Link href="/pescador" onClick={() => guardarEscolha("pescador")} className={CARTAO}>
            <Faixa icone="barco" cor="bg-turquesa-claro text-turquesa-forte" />
            <Rodape titulo="Sou pescador" frase="Veja seus pedidos e seu saldo" />
          </Link>

          <p className="mt-auto pt-5 text-center text-base font-semibold text-suave">
            Pescar melhor. Vender antes. <span className="text-azul">Perder menos.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
