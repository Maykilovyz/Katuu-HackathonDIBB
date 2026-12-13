import { Icone } from "./Icone";
import type { FormaEntrega, StatusReservaAgendada } from "@/lib/tipos";

const INDICE: Partial<Record<StatusReservaAgendada, number>> = { reservada: 0, conferida: 1, paga: 2, retirada: 3 };

/**
 * Os 4 passos do peixe agendado: Reservado → Lote conferido → Pago → Retirado.
 * Passos já feitos ganham ✓; o passo de agora fica destacado (aria-current="step").
 */
export function LinhaDoTempo({ status, entrega }: { status: StatusReservaAgendada; entrega: FormaEntrega }) {
  const atual = INDICE[status];
  if (atual === undefined) return null;
  const passos = ["Reservado", "Lote conferido", "Pago", entrega === "entrega" ? "Entregue" : "Retirado"];

  return (
    <ol aria-label="Andamento do pedido" className="cartao mt-3 grid grid-cols-4 px-2 py-3">
      {passos.map((p, i) => {
        const feito = i <= atual;
        const agora = i === atual;
        return (
          <li key={p} aria-current={agora ? "step" : undefined} className="relative flex flex-col items-center text-center">
            {i > 0 && <span aria-hidden className={`absolute right-1/2 top-[1.125rem] h-1 w-full -translate-y-1/2 ${feito ? "bg-azul" : "bg-borda"}`} />}
            <span
              className={`relative z-10 grid size-9 place-items-center rounded-full font-titulo text-base font-extrabold ${
                feito ? "bg-azul text-branco" : "bg-borda text-suave"
              } ${agora ? "ring-4 ring-azul-claro" : ""}`}
            >
              {feito ? <Icone nome="check" tamanho={18} espessura={2.6} /> : i + 1}
            </span>
            <span className={`mt-2 px-0.5 text-sm leading-tight ${agora ? "font-extrabold text-tinta" : feito ? "font-semibold text-tinta" : "text-suave"}`}>
              {p}
              {agora && <span className="sr-only"> (passo atual)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
