import Link from "next/link";
import { Icone } from "./Icone";
import type { Especie } from "@/lib/tipos";

/**
 * "Tudo" + cada espécie, todas à vista (quebram linha, sem arrastar para o lado).
 *  - modo "link" (início): 1 toque leva à lista já filtrada.
 *  - modo "filtro" (/agendar): botões com aria-pressed que trocam o filtro da lista.
 */
type Props = { especies: Especie[] | null; rotulo: string } & (
  | { modo: "link" }
  | { modo: "filtro"; ativa: string | null; onEscolher: (id: string | null) => void }
);

const BASE = "inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-base font-bold transition-colors";
const NORMAL = `${BASE} cartao text-tinta`;
const ATIVA = `${BASE} bg-marinho text-branco`;

export function FileiraEspecies(props: Props) {
  const { especies, rotulo } = props;

  if (!especies) {
    return (
      <div className="mt-4 flex flex-wrap gap-2" aria-busy>
        {[5, 9, 7, 6].map((l, i) => (
          <span key={i} className="cartao h-12 animate-pulse rounded-full" style={{ width: `${l}rem` }} />
        ))}
      </div>
    );
  }

  const opcoes: { id: string | null; nome: string }[] = [{ id: null, nome: "Tudo" }, ...especies.map((e) => ({ id: e.id, nome: e.nome }))];

  if (props.modo === "link") {
    return (
      <nav aria-label={rotulo} className="mt-4">
        <ul className="flex flex-wrap gap-2">
          {opcoes.map((o) => (
            <li key={o.id ?? "tudo"}>
              <Link href={o.id ? `/agendar?especie=${o.id}` : "/agendar"} className={NORMAL}>
                <Icone nome={o.id ? "peixe" : "tudo"} tamanho={20} className="text-azul" />
                {o.nome}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <div role="group" aria-label={rotulo} className="mt-4 flex flex-wrap gap-2">
      {opcoes.map((o) => {
        const ativa = props.ativa === o.id;
        return (
          <button key={o.id ?? "tudo"} type="button" aria-pressed={ativa} onClick={() => props.onEscolher(o.id)} className={ativa ? ATIVA : NORMAL}>
            <Icone nome={o.id ? "peixe" : "tudo"} tamanho={20} className={ativa ? "text-folha" : "text-azul"} />
            {o.nome}
          </button>
        );
      })}
    </div>
  );
}
