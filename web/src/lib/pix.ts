/**
 * Gera um "Pix copia e cola" estático (BR Code / EMV) para o protótipo.
 * A chave é fictícia: o QR tem o formato real, mas não movimenta dinheiro.
 * Na versão real, o QR vem da API do Mercado Pago ou Asaas, e a
 * confirmação chega por webhook.
 */
function campo(id: string, valor: string) {
  return id + String(valor.length).padStart(2, "0") + valor;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "");

export function gerarPixCopiaECola({
  chave,
  nome,
  cidade,
  valor,
  txid,
}: {
  chave: string;
  nome: string;
  cidade: string;
  valor: number;
  txid: string;
}): string {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
  const payload =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", valor.toFixed(2)) +
    campo("58", "BR") +
    campo("59", semAcento(nome).slice(0, 25) || "PRODUTOR") +
    campo("60", semAcento(cidade).slice(0, 15) || "BELEM") +
    campo("62", campo("05", semAcento(txid).replace(/ /g, "").slice(0, 25) || "***")) +
    "6304";
  return payload + crc16(payload);
}
