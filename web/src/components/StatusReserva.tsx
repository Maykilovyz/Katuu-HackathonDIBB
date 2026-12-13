import type { StatusReserva as Status } from "@/lib/tipos";

// Palavras do dia a dia, sem jargão
const ESTILO: Record<Status, { rotulo: string; classe: string }> = {
  pendente: { rotulo: "Falta pagar", classe: "bg-miriti-claro text-miriti-escuro" },
  paga: { rotulo: "Pago · pode buscar", classe: "bg-azul text-branco" },
  retirada: { rotulo: "Entregue", classe: "bg-marinho-claro text-marinho" },
  cancelada: { rotulo: "Cancelado", classe: "bg-borda text-suave" },
};

export function StatusReserva({ status }: { status: Status }) {
  const e = ESTILO[status];
  return <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-sm font-bold ${e.classe}`}>{e.rotulo}</span>;
}
