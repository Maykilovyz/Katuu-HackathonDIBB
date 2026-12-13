"use client";

import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Verbos simples e nome sempre visível (ícone sozinho confunde quem tem pouca prática)
const ITENS = [
  { href: "/", rotulo: "Comprar", icone: "M3 10h18l-2 10H5L3 10z M8 10l4-6 4 6", ativo: (p: string) => p === "/" || p.startsWith("/agendar") || p.startsWith("/oferta") },
  { href: "/reservas", rotulo: "Meus pedidos", icone: "M6 3h12v18l-3-2-3 2-3-2-3 2V3z M9 8h6 M9 12h6", ativo: (p: string) => p.startsWith("/reserva") || p.startsWith("/pedido") },
  { href: "/produtor", rotulo: "Vender", icone: "M3 14h18l-3 5H6l-3-5z M12 3v11 M12 4l6 7h-6", ativo: (p: string) => p.startsWith("/produtor") },
];

/** Barra inferior flutuante (azul Katuu). O item ativo depende da URL (tempo de execução). */
export function Navegacao() {
  return (
    <Suspense fallback={<BarraNavegacao pathname="" />}>
      <NavegacaoAtiva />
    </Suspense>
  );
}

/** Telas com barra de ação própria embaixo ou área própria (ex.: Comprar, Reservar, /pescador, /verificar). */
const SEM_BARRA = [/^\/oferta\//, /^\/agendar\/[^/]+/, /^\/pescador(\/|$)/, /^\/verificar(\/|$)/];

function NavegacaoAtiva() {
  const pathname = usePathname();
  const caminhoAnterior = useRef(pathname);

  useEffect(() => {
    if (caminhoAnterior.current === pathname) return;
    caminhoAnterior.current = pathname;
    if (
      pathname === "/produtor" ||
      pathname === "/produtor/nova-oferta" ||
      pathname === "/reconhecer" ||
      pathname.startsWith("/pedido/") ||
      pathname.startsWith("/agendar/") ||
      pathname.startsWith("/oferta/")
    ) {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  if (SEM_BARRA.some((r) => r.test(pathname))) return null;
  return <BarraNavegacao pathname={pathname} />;
}

function BarraNavegacao({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto mx-auto grid max-w-sm grid-cols-3 gap-1 rounded-[1.75rem] bg-marinho p-1.5 shadow-flutuante">
        {ITENS.map(({ href, rotulo, icone, ativo }) => {
          const atual = ativo(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={atual ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-3xl text-sm font-bold transition-colors ${
                  atual ? "bg-fundo text-marinho" : "text-branco/80 hover:text-branco"
                }`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={icone} />
                </svg>
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
