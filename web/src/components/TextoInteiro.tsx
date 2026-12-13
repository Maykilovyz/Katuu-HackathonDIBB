/**
 * Não deixa o navegador quebrar a linha no hífen de nomes como "Ver-o-Peso"
 * (ficaria "Ver-o-" numa linha e "Peso" na outra). Quebra só nos espaços.
 */
export function TextoInteiro({ children }: { children: string }) {
  const partes = children.split(/(\s+)/);
  return (
    <>
      {partes.map((p, i) =>
        p.includes("-") ? (
          <span key={i} className="whitespace-nowrap">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  );
}
