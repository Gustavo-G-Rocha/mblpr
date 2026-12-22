// Pix copia e cola (BR Code estático, padrão EMV do Banco Central).

export interface DadosPix {
  chave: string;
  /** Nome do titular da conta. Vai sem acento e com no máximo 25 caracteres. */
  titular: string;
  /** Cidade do titular, no máximo 15 caracteres. */
  cidade: string;
  /** Em reais. Sem valor, a pessoa digita no app do banco. */
  valor?: number;
  /** Identificador que aparece no extrato: letras e números, até 25. */
  txid?: string;
}

/**
 * Põe a chave no formato do Banco Central (Manual Operacional do DICT, seção 1).
 * O que não reconhece vira erro e o site não monta: telefone sem +55 tem 11 números, igual a um CPF, e o dinheiro iria para outra pessoa.
 */
export function chavePix(bruta: string): string {
  const c = bruta.trim(), junta = c.replace(/[\s().\/-]/g, '');
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && c.length <= 77) return c.toLowerCase();
  if (/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(c)) return c.toLowerCase();
  if (/^\+55\d{10,11}$/.test(junta)) return junta;
  if (/^[\dA-Z]{12}\d{2}$/i.test(junta)) return junta.toUpperCase();
  throw new Error(`Chave Pix fora do padrão: "${bruta}". Use telefone com +55 e DDD, e-mail, CNPJ ou chave aleatória.`);
}

const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor;

const semAcento = (texto: string, max: number) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no campo 63. */
export function crc16(texto: string): string {
  let c = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    c ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

export function codigoPix({ chave, titular, cidade, valor, txid }: DadosPix): string {
  if (valor !== undefined && !(Number.isFinite(valor) && valor > 0 && valor < 1e10)) throw new Error('Valor inválido');
  const id = (txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const corpo =
    campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chavePix(chave))) +
    campo('52', '0000') +
    campo('53', '986') +
    (valor ? campo('54', valor.toFixed(2)) : '') +
    campo('58', 'BR') +
    campo('59', semAcento(titular, 25) || 'MBL PARANA') +
    campo('60', semAcento(cidade, 15) || 'CURITIBA') +
    campo('62', campo('05', id)) +
    '6304';
  return corpo + crc16(corpo);
}

/** "R$ 1.234,50" ou "50" -> 1234.5 / 50. Devolve null quando não dá para entender. */
export function lerValor(texto: string): number | null {
  const limpo = texto.replace(/[^\d.,]/g, '');
  if (!limpo) return null;
  const normal = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : /^\d{1,3}(\.\d{3})+$/.test(limpo) ? limpo.replace(/\./g, '') : limpo;
  const n = Number(normal);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
