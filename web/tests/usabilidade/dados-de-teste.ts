/**
 * Dados que o preparar.ts cria antes dos testes. Só peixe inteiro, como no app.
 * Os ids gerados no banco chegam aos testes por variáveis de ambiente (ver `dado`).
 */

export const PRODUTOR_TESTE = "Seu Teste";

/** Fecha o Dia (sobra de hoje, preço caindo). */
export const PEIXE = "Tambaqui de teste";
export const PEIXE_2 = "Pescada de teste";

/** Peixe agendado com bastante peixe: todos os testes reservam nele. */
export const AGENDADO = { precoKg: 15, previstoKg: 500, origem: "rio Guamá", inicio: "04:00", fim: "07:00" };
/** Peixe agendado com só 2,5 kg: ninguém reserva, serve para testar o limite do “+”. */
export const AGENDADO_POUCO = { precoKg: 20, previstoKg: 2.5, origem: "baía do Guajará", inicio: "07:00", fim: "09:00" };

/** Comissão da Katuu, paga por quem compra. */
export const TAXA_KATUU = 0.1;

/** Endereço de teste para a entrega na rota. */
export const RUA_TESTE = "Rua dos Testes, 100";
export const BAIRRO_TESTE = "Campina";
export const ENDERECO_TESTE = `${RUA_TESTE}, ${BAIRRO_TESTE}`;

type Chave =
  | "PRODUTOR_ID"
  | "AGENDADO_ID"
  | "AGENDADO_POUCO_ID"
  | "ESPECIE_ID"
  | "ESPECIE_NOME"
  | "OUTRA_ESPECIE_ID"
  | "OUTRA_ESPECIE_NOME"
  | "TOTAL_ESPECIES"
  | "TAXA_ENTREGA";

/** Lê um dado gravado pelo preparar.ts (process.env passa do globalSetup para os testes). */
export function dado(chave: Chave): string {
  const valor = process.env[`KATUU_TESTE_${chave}`];
  if (!valor) throw new Error(`KATUU_TESTE_${chave} não definido: o preparar.ts rodou?`);
  return valor;
}

export function gravarDado(chave: Chave, valor: string | number) {
  process.env[`KATUU_TESTE_${chave}`] = String(valor);
}
