import Image from "next/image";
import logoDegrade from "@/assets/katuu-logo.png";
import logoBranca from "@/assets/katuu-logo-branca.png";

/**
 * Logo Katuu (guia de marca): o peixe em espaço negativo atravessa os dois "u",
 * do azul do rio ao verde da folha.
 * Regras: não distorcer nem esticar, não trocar as cores do degradê, não aplicar
 * sobre foto movimentada. Tamanho mínimo na tela: 120 px de largura.
 *  - "claro": degradê, sobre fundo claro (uso principal)
 *  - "escuro": negativa branca, sobre o azul Katuu
 */
type Fundo = "claro" | "escuro";

const MINIMO = 120;

export function LogoKatuu({ fundo = "claro", largura = MINIMO, prioridade = false }: { fundo?: Fundo; largura?: number; prioridade?: boolean }) {
  const imagem = fundo === "claro" ? logoDegrade : logoBranca;
  const l = Math.max(largura, MINIMO);
  return (
    <Image
      src={imagem}
      alt="Katuu"
      width={l}
      height={Math.round((l * imagem.height) / imagem.width)}
      priority={prioridade}
      sizes={`${l}px`}
    />
  );
}
