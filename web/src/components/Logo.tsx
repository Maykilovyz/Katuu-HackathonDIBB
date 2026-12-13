/**
 * Assinatura CirFra (guia de marca; o nome perdeu o "E-" por decisão do time):
 *  - arco aberto: circuito comercial e curva do rio, sem fechamento de intermediário
 *  - ponte açafrão: travessia que liga as duas margens
 *  - dois nós: produtor e comprador nos terminais do arco, com o mesmo peso
 * Regras: não distorcer, não recolorir fora da paleta, não girar, sem sombra/contorno.
 */
type Fundo = "claro" | "escuro";

const CORES: Record<Fundo, { arco: string; ponte: string; noTopo: string; noBase: string; miolo: string; texto: string }> = {
  // sobre areia/creme: mata + nós terracota e rio
  claro: { arco: "#173f2c", ponte: "#e3a72f", noTopo: "#c65d3b", noBase: "#155e75", miolo: "#fdf8ec", texto: "#173f2c" },
  // sobre mata/rio/terracota/vinho: creme + nós terracota e açafrão
  escuro: { arco: "#fdf8ec", ponte: "#e3a72f", noTopo: "#c65d3b", noBase: "#e3a72f", miolo: "#173f2c", texto: "#fdf8ec" },
};

export function SimboloCirFra({ fundo = "claro", tamanho = 40, className = "" }: { fundo?: Fundo; tamanho?: number; className?: string }) {
  const c = CORES[fundo];
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" aria-hidden className={className}>
      <path d="M63.9 23A33 33 0 1 0 63.9 77" fill="none" stroke={c.arco} strokeWidth="18" />
      <rect x="38" y="44" width="54" height="12" rx="6" fill={c.ponte} />
      <circle cx="66" cy="21" r="9.5" fill={c.noTopo} />
      <circle cx="66" cy="21" r="3.5" fill={c.miolo} />
      <circle cx="66" cy="79" r="9.5" fill={c.noBase} />
      <circle cx="66" cy="79" r="3.5" fill={c.miolo} />
    </svg>
  );
}

/** Assinatura horizontal (uso principal): símbolo + "CirFra". */
export function LogoCirFra({ fundo = "claro", tamanho = 36 }: { fundo?: Fundo; tamanho?: number }) {
  const c = CORES[fundo];
  return (
    <span className="inline-flex items-center gap-2" aria-label="CirFra" role="img">
      <SimboloCirFra fundo={fundo} tamanho={tamanho} />
      <span aria-hidden className="font-titulo font-extrabold leading-none tracking-tight" style={{ color: c.texto, fontSize: tamanho * 0.66 }}>
        CirFra
      </span>
    </span>
  );
}
