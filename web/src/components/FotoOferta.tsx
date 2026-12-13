/* eslint-disable @next/next/no-img-element -- fotos vêm do Storage/WhatsApp, domínios variáveis */
import { IconeCategoria } from "./Icone";
import type { Categoria } from "@/lib/tipos";

// Cada categoria numa cor da paleta (rio, terracota, açaí/vinho, açafrão, oliva, areia)
const TONS: Record<Categoria, string> = {
  peixe: "bg-rio-claro text-rio",
  camarao: "bg-terracota-claro text-terracota-escuro",
  acai: "bg-[#ecdde3] text-vinho",
  frutas: "bg-acafrao-claro text-[#8a5a10]",
  verduras: "bg-[#e5e8cc] text-oliva",
  farinha: "bg-[#ecdcbd] text-[#7a5a2e]",
  outros: "bg-mata-claro text-mata",
};

export function FotoOferta({
  url,
  categoria,
  alt,
  className = "",
  tamanhoIcone = 34,
}: {
  url: string | null;
  categoria: Categoria;
  alt: string;
  className?: string;
  tamanhoIcone?: number;
}) {
  if (url) {
    return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`grid place-items-center ${TONS[categoria]} ${className}`}>
      <IconeCategoria categoria={categoria} tamanho={tamanhoIcone} espessura={1.6} />
    </div>
  );
}
