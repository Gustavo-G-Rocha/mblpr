import dados from './loja.json';
export interface Produto { slug: string; nome: string; detalhe?: string; preco: number; secao: string }

export const produtos = dados.produtos as Produto[];
export const secoes = dados.secoes;
export const conferidoEm = dados.conferidoEm;

export const LOJA = 'https://loja.mbl.org.br/';
export const linkProduto = (p: Produto) => `${LOJA}produtos/${p.slug}/`;
/** Cinco cores para fileiras de duas, três e quatro peças: a mesma cor nunca cai embaixo dela mesma. */
const CORES = ['gralha', 'kraft', 'pinhao', 'ciano', 'kraft-claro'];
export const corDaPeca = (i: number) => `var(--${CORES[i % CORES.length]})`;
export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const data = (iso: string) => iso.split('-').reverse().join('/');

/** Pega produtos pelo slug, na ordem pedida, ignorando os que saíram do catálogo. */
export const pegar = (slugs: string[]) => slugs.flatMap((s) => produtos.find((p) => p.slug === s) ?? []);
