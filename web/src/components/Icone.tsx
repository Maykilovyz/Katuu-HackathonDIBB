import type { Categoria } from "@/lib/tipos";

/** Ícones de traço fino (24x24). Os caminhos também são usados no HTML dos marcadores do mapa. */
export const CAMINHOS = {
  peixe: "M3 12c3-5 9-6.5 14-3l4-3v12l-4-3c-5 3.5-11 2-14-3z M14.5 10.5h.01",
  camarao: "M17 4c-6 0-10.5 4-10.5 9a6 6 0 0 0 6 6h1.5 M17 4c1.6 1.4 1.4 4-1 4.5 M11 8.2l2 3 M8 11.5l3.2 1 M7.4 15.5l3.4-.6 M17 4l3-2 M14 19l2 2.5 M14 19l-1 2.6",
  acai: "M5 15.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M13 15.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M12 7V3 M12 4.5c1.5-1.5 3.5-1.5 5-.5",
  frutas: "M12 7.5c-4.5-2.2-8.5 1-7.5 6.3C5.4 18.7 8.6 21.4 12 20.5c3.4.9 6.6-1.8 7.5-6.7.9-5.3-3-8.5-7.5-6.3z M12 7.5c0-2 1-3.6 3-4.5",
  verduras: "M5 19C5 10.5 11 4.5 20 4.5c0 8.5-6 14.5-15 14.5z M5 19l9-9",
  farinha: "M7 8.5h10l2 11.5H5L7 8.5z M9 8.5 8 4h8l-1 4.5 M9.5 14h5",
  outros: "M3 10h18l-2 10H5L3 10z M8 10l4-6 4 6",
  // interface
  tudo: "M4 4h6.5v6.5H4z M13.5 4H20v6.5h-6.5z M4 13.5h6.5V20H4z M13.5 13.5H20V20h-6.5z",
  local: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 7.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
  relogio: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16 M12 8v4l2.5 2",
  seta: "M9 6l6 6-6 6",
  voltar: "M15 6l-6 6 6 6",
  mais: "M12 5v14 M5 12h14",
  maisCirculo: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 8v8 M8 12h8",
  check: "M5 12.5l4.5 4.5L19 7.5",
  balanca: "M12 4v16 M5 20h14 M4 9l3-5 3 5a3 3 0 0 1-6 0z M14 9l3-5 3 5a3 3 0 0 1-6 0z M7 4h10",
  moeda: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M14.8 9.2c-.6-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 3 5.6 1.4 5.6 4.3 0 1.3-1.2 2.1-2.8 2.1-1.3 0-2.4-.6-2.9-1.5 M12 6.3v1.5 M12 16.3v1.4",
  pessoas: "M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7z M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.8c2 .8 3.2 2.6 3.5 5.2",
  camera: "M4 8h3l2-3h6l2 3h3v11H4V8z M12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7",
  zap: "M4 20l1.2-4A8 8 0 1 1 8 18.8L4 20z M9 9.5c.3 2.5 2.5 4.7 5 5l1.2-1.3 2 1-.6 1.6c-3.8.3-8.2-4-7.9-7.9l1.6-.6 1 2L9 9.5z",
  estrela: "M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9L12 3.5z",
  pix: "M12 3l4 4-4 4-4-4 4-4z M12 13l4 4-4 4-4-4 4-4z M3 12l4-4 4 4-4 4-4-4z M13 12l4-4 4 4-4 4-4-4z",
  barco: "M3 14h18l-3 5H6l-3-5z M12 3v11 M12 4l6 7h-6",
  casa: "M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-5h4v5",
  lista: "M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  escudo: "M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z M9.5 12l2 2 3.5-4",
  ajuda: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M9.5 9a2.5 2.5 0 0 1 5 .8c0 1.7-2.5 2.2-2.5 3.7 M12 17h.01",
  carteira: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z M4 10h16 M15 14h2",
  documento: "M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M14 3v5h5 M9 13h6 M9 17h4",
  adiantar: "M12 4v10 M8 10l4 4 4-4 M4 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0",
  lupa: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M16.5 16.5L20 20",
  qr: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2 M14 18h2 M18 18h2v2 M7 7h0.01 M17 7h0.01 M7 17h0.01",
} as const;

export type NomeIcone = keyof typeof CAMINHOS;

export function Icone({
  nome,
  tamanho = 22,
  className = "",
  espessura = 1.8,
  preenchido = false,
}: {
  nome: NomeIcone;
  tamanho?: number;
  className?: string;
  espessura?: number;
  preenchido?: boolean;
}) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill={preenchido ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={espessura}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d={CAMINHOS[nome]} />
    </svg>
  );
}

export function IconeCategoria({ categoria, ...resto }: { categoria: Categoria } & Omit<Parameters<typeof Icone>[0], "nome">) {
  return <Icone nome={categoria} {...resto} />;
}
