// Textos que a pessoa manda para o núcleo. Tudo é montado no aparelho dela e pode ser editado antes de enviar.
import { reais } from './catalogo.ts';
const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' });
const limpar = (t = '') => t.replace(/\s+/g, ' ').trim();
const quem = (nome?: string, cidade?: string) => {
  const n = limpar(nome), c = limpar(cidade);
  if (n && c) return `Sou ${n}, de ${c}.`;
  if (n) return `Sou ${n}.`;
  return c ? `Sou de ${c}.` : '';
};
const juntar = (...partes: string[]) => partes.filter(Boolean).join(' ');

export const participar = (cidade?: string) => juntar('Oi, MBL Paraná!', quem('', cidade), 'Quero participar do movimento. Como começo?');

/** `de` vem de regioes.ts: "do Oeste". */
export const pedirGrupo = ({ nome, cidade, de }: { nome?: string; cidade?: string; de: string }) =>
  juntar('Oi, MBL Paraná!', quem(nome, cidade), `Quero entrar no grupo de WhatsApp ${de}.`);

export const interesseMailClub = ({ nome, cidade, faixa }: { nome?: string; cidade?: string; faixa?: string }) =>
  juntar('Oi, MBL Paraná!', quem(nome, cidade), 'Quero entrar na lista de interesse do Mail Club.', limpar(faixa) && `Por mês, eu pagaria ${limpar(faixa)}.`);

export const apoiar = ({ nome, cidade, formas, detalhe }: { nome?: string; cidade?: string; formas: string[]; detalhe?: string }) => {
  const d = limpar(detalhe).replace(/^\p{Ll}/u, (l) => l.toLocaleUpperCase('pt-BR'));
  return juntar('Oi, MBL Paraná!', quem(nome, cidade), 'Quero apoiar o núcleo.', formas.length ? `Posso ${lista.format(formas)}.` : '', d && (/[.!?]$/.test(d) ? d : `${d}.`));
};

export interface ItemDoPedido { nome: string; tamanho: string; qtd: number; preco: number }
/** Uma linha por peça, para o núcleo conferir de olho. */
export const pedido = ({ nome, itens, cep, frete }: { nome?: string; itens: ItemDoPedido[]; cep: string; frete: { id: string; preco: number } }) => [
  juntar('Oi, MBL Paraná!', quem(nome), 'Quero fazer este pedido:'),
  ...itens.map((i) => `${i.qtd} x ${i.nome}${i.tamanho && `, tamanho ${i.tamanho}`}: ${reais(i.qtd * i.preco)}`),
  `Frete estimado por ${frete.id} para o CEP ${cep}: ${reais(frete.preco)}`,
  `Total estimado: ${reais(itens.reduce((s, i) => s + i.qtd * i.preco, frete.preco))}`,
  'Tem em estoque? Como eu pago?',
].join('\n');

export const votarEstampa = (estampa: string, cor: string) => `Oi, MBL Paraná! Das ideias de estampa do site, eu usaria a ${estampa}, na camiseta ${cor}.`;
