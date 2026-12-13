/** Lê do localStorage com segurança (servidor, modo privado, bloqueado). */
export function lerLocal(chave: string): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(chave) ?? "";
  } catch {
    return "";
  }
}

export function gravarLocal(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor);
  } catch {}
}
