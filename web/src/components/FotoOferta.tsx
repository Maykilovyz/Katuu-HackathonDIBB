/* eslint-disable @next/next/no-img-element -- fotos vêm do Storage/WhatsApp, domínios variáveis */
import { IconeCategoria } from "./Icone";
import type { Categoria } from "@/lib/tipos";

// Cada categoria num tom da paleta Katuu (fundo claro + ícone num tom forte, contraste AA)
const TONS: Record<Categoria, string> = {
  peixe: "bg-azul-claro text-azul",
  camarao: "bg-miriti-claro text-miriti-escuro",
  acai: "bg-marinho-claro text-marinho",
  frutas: "bg-folha-claro text-folha-forte",
  verduras: "bg-turquesa-claro text-turquesa-forte",
  farinha: "bg-[#efe6d6] text-[#6e5326]",
  outros: "bg-[#e8edf1] text-suave",
};

export function FotoOferta({
  url,
  categoria,
  alt,
  className = "",
  tamanhoIcone = 34,
  mostrarSelo = false,
}: {
  url: string | null;
  categoria: Categoria;
  alt: string;
  className?: string;
  tamanhoIcone?: number;
  /** Mostra o selo "Foto ilustrativa" (só nas fotos grandes: o texto precisa de 14 px). */
  mostrarSelo?: boolean;
}) {
  // Fotos do catálogo (web/public/peixes) não são do lote: a pessoa precisa saber disso.
  const ilustrativa = !!url?.startsWith("/peixes/");
  if (url && ilustrativa && mostrarSelo) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img src={url} alt={`${alt} (foto ilustrativa)`} loading="lazy" className="h-full w-full object-cover" />
        <span aria-hidden className="absolute bottom-2 left-2 rounded-full bg-tinta/85 px-2.5 py-0.5 text-sm font-semibold text-branco">
          Foto ilustrativa
        </span>
      </div>
    );
  }
  if (url) {
    return <img src={url} alt={ilustrativa ? `${alt} (foto ilustrativa)` : alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`grid place-items-center ${TONS[categoria]} ${className}`}>
      <IconeCategoria categoria={categoria} tamanho={tamanhoIcone} espessura={1.6} />
    </div>
  );
}
