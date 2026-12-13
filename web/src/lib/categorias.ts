import type { Categoria, TipoProdutor } from "./tipos";

export const CATEGORIAS: { valor: Categoria; rotulo: string }[] = [
  { valor: "peixe", rotulo: "Peixe" },
  { valor: "camarao", rotulo: "Camarão" },
  { valor: "acai", rotulo: "Açaí" },
  { valor: "frutas", rotulo: "Frutas" },
  { valor: "verduras", rotulo: "Verduras" },
  { valor: "farinha", rotulo: "Farinha" },
  { valor: "outros", rotulo: "Outros" },
];

export const rotuloCategoria = (c: Categoria) => CATEGORIAS.find((x) => x.valor === c)?.rotulo ?? c;

export const TIPOS_PRODUTOR: { valor: TipoProdutor; rotulo: string }[] = [
  { valor: "pescador", rotulo: "Pescador(a)" },
  { valor: "agricultor", rotulo: "Agricultor(a) familiar" },
  { valor: "ribeirinho", rotulo: "Ribeirinho(a)" },
  { valor: "extrativista", rotulo: "Extrativista" },
];

export const rotuloTipo = (t: TipoProdutor) => TIPOS_PRODUTOR.find((x) => x.valor === t)?.rotulo ?? t;

/** Centro de Belém, usado quando o usuário não libera a localização. */
export const BELEM = { lat: -1.4558, lng: -48.4902 };
