// O carrinho fica só no aparelho. Guarda a peça e a quantidade; nome e preço vêm sempre do catálogo.
import type { Catalogo, Produto } from '../lib/catalogo';

const CHAVE = 'mblpr:carrinho';
export const MAXIMO = 20;
export interface Item { slug: string; tamanho: string; qtd: number }
export interface Linha extends Item { produto: Produto }
let reserva: Item[] | null = null; // quando o aparelho não deixa guardar

export function lerCarrinho(): Item[] {
  if (reserva) return reserva;
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(d) ? d.filter((i) => typeof i?.slug === 'string' && typeof i.tamanho === 'string' && Number.isInteger(i.qtd) && i.qtd > 0 && i.qtd <= MAXIMO) : [];
  } catch {
    return [];
  }
}
export function guardarCarrinho(itens: Item[]) {
  reserva = null;
  try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { reserva = itens; }
}
/** Muda a quantidade de uma peça num tamanho. Chegou a zero, ela sai. */
export function somar(slug: string, tamanho: string, quanto: number) {
  const itens = lerCarrinho().map((i) => ({ ...i })), atual = itens.find((i) => i.slug === slug && i.tamanho === tamanho);
  if (atual) atual.qtd = Math.min(MAXIMO, atual.qtd + quanto);
  else itens.push({ slug, tamanho, qtd: quanto });
  guardarCarrinho(itens.filter((i) => i.qtd > 0));
}
/** Junta o carrinho com o catálogo. Peça que saiu, esgotou ou perdeu aquele tamanho não entra. */
export const linhas = (c: Catalogo): Linha[] => lerCarrinho().flatMap((i) => {
  const produto = c.produtos.find((p) => p.slug === i.slug);
  return produto && !produto.esgotado && (produto.tamanhos.length ? produto.tamanhos.includes(i.tamanho) : !i.tamanho) ? [{ ...i, produto }] : [];
});
