/**
 * Como chamar a pessoa: "Seu Raimundo Silva" → "Seu Raimundo";
 * "Dona Socorro" → "Dona Socorro"; "Maria Souza" → "Maria".
 */
export function primeiroNome(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const tratamento = /^(seu|dona|dom|tia|tio|sr\.?|sra\.?)$/i.test(partes[0]);
  return partes.slice(0, tratamento ? 2 : 1).join(" ");
}
