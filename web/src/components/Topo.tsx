import Link from "next/link";
import { LogoKatuu } from "./Logo";

/** Cabeçalho com a logo à esquerda e um elemento opcional à direita (chip). */
export function Topo({ direita }: { direita?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 py-3">
      <Link href="/" aria-label="Katuu, início" className="flex min-h-11 items-center">
        <LogoKatuu largura={128} prioridade />
      </Link>
      {direita}
    </header>
  );
}

export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-superficie px-3.5 py-2 text-sm font-semibold text-marinho shadow-cartao">
      {children}
    </span>
  );
}
