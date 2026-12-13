/**
 * Ver-o-Peso em traço (como no PDF das telas do pescador): as quatro torres de
 * ferro com ponta, o frontão no meio, os arcos, a beira da baía e um barco.
 * Decorativo; a posição e a cor vêm de `className`.
 */
export function DesenhoVerOPeso({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1160 600"
      preserveAspectRatio="xMaxYMax meet"
      className={`pointer-events-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M143,8 V50 M95,200 L143,50 L191,200 Z M101,200 V485 M185,200 V485 M121,350 V307 a22 22 0 0 1 44 0 V350 Z M451,8 V50 M403,200 L451,50 L499,200 Z M409,200 V485 M493,200 V485 M429,350 V307 a22 22 0 0 1 44 0 V350 Z M818,8 V50 M770,200 L818,50 L866,200 Z M776,200 V485 M860,200 V485 M796,350 V307 a22 22 0 0 1 44 0 V350 Z M1127,8 V50 M1079,200 L1127,50 L1175,200 Z M1085,200 V485 M1169,200 V485 M1105,350 V307 a22 22 0 0 1 44 0 V350 Z M493,200 L635,118 L776,200 M493,212 H776 M185,280 L260,235 H409 M493,235 H776 M860,235 H1010 L1085,280 M185,280 H409 M493,280 H776 M860,280 H1085 M210,485 V390 a30 30 0 0 1 60 0 V485 M300,485 V390 a30 30 0 0 1 60 0 V485 M560,485 V375 a75 75 0 0 1 150 0 V485 M578,485 V420 a22 22 0 0 1 44 0 V485 M648,485 V420 a22 22 0 0 1 44 0 V485 M885,485 V390 a30 30 0 0 1 60 0 V485 M995,485 V390 a30 30 0 0 1 60 0 V485 M30,485 H1160" />
      <path d="M10,532 q50 -18 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0" />
      <path d="M840,578 H1045 L1020,598 H865 Z M940,578 V512 M940,514 L992,546 H940" />
    </svg>
  );
}
