import { tempoRestante } from "@/lib/preco";
import { Icone } from "./Icone";

/** Selo de tempo restante; fica em tom de urgência na última hora. */
export function Contador({ expiraEm, agora, compacto = false }: { expiraEm: string; agora: number | null; compacto?: boolean }) {
  if (agora === null) return <span className="inline-block h-6 w-16 animate-pulse rounded-full bg-borda" />;
  const ms = new Date(expiraEm).getTime() - agora;
  const urgente = ms > 0 && ms < 60 * 60 * 1000;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${
        ms <= 0 ? "bg-borda text-suave" : urgente ? "bg-terracota-forte text-creme" : "bg-fundo text-acai"
      }`}
    >
      <Icone nome="relogio" tamanho={15} espessura={2.2} />
      <span className="sr-only">Tempo restante: </span>
      {ms <= 0 ? "encerrada" : compacto ? tempoRestante(expiraEm, agora) : `acaba em ${tempoRestante(expiraEm, agora)}`}
    </span>
  );
}
