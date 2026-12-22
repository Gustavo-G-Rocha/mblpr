// Regras do catálogo da loja, usadas pela vitrine, pelo carrinho e por /admin/.
export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XGG'];
/** Cinco cores para fileiras de duas, três e quatro peças: a mesma cor nunca cai embaixo dela mesma. */
export const CORES = { gralha: 'Azul', kraft: 'Kraft', pinhao: 'Terra', ciano: 'Ciano', 'kraft-claro': 'Areia' } as const;
/** Medidas do pacote fechado, em quilos e centímetros. São estimativas: pese e meça um pacote de verdade e corrija aqui. */
export const PACOTES = {
  camiseta: { nome: 'Camiseta', peso: 0.25, comprimento: 28, largura: 20, altura: 4 },
  moletom: { nome: 'Moletom', peso: 0.8, comprimento: 35, largura: 28, altura: 10 },
} as const;
export type Cor = keyof typeof CORES;
export type Pacote = keyof typeof PACOTES;

export interface Produto {
  slug: string; nome: string; detalhe?: string; preco: number; secao: string;
  /** Vazio: peça de tamanho único. */
  tamanhos: string[];
  pacote: Pacote;
  /** Sem foto, a peça é um quadrado desta cor; sem cor, vale a da posição na fileira. */
  cor?: Cor; foto?: string;
  destaque?: boolean; esgotado?: boolean;
}
export interface Secao { id: string; nome: string }
export interface Catalogo { atualizadoEm: string; secoes: Secao[]; produtos: Produto[] }

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const corDaPeca = (p: Produto, i: number) => `var(--${p.cor ?? Object.keys(CORES)[i % 5]})`;

/** "1.234,56", "89,9" e "89.90" viram número; o resto vira NaN. */
export function lerPreco(texto: string) {
  const t = texto.replace(/R\$|\s/g, '');
  return /^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(t) ? Number(/,|\.\d{3}(\.|$)/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t) : NaN;
}

/** Endereço da peça: só letra, número e traço, sem repetir os que já existem. */
export function criarSlug(nome: string, usados: string[]) {
  const base = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'peca';
  let slug = base;
  for (let n = 2; usados.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const FOTO = /^(loja\/fotos\/[\w-]+\.jpg|data:image\/jpeg;base64,[\w+/=]+)$/;
/** Confere um catálogo que veio da rede ou do aparelho. Peça com defeito fica de fora; catálogo sem jeito vira null. */
export function sanear(bruto: unknown): Catalogo | null {
  const c = bruto as Catalogo;
  if (!c || typeof c.atualizadoEm !== 'string' || !Array.isArray(c.secoes) || !Array.isArray(c.produtos)) return null;
  const vistos = new Set<string>();
  const produtos = c.produtos.filter((p) => {
    const bom = p && /^[\w-]+$/.test(p.slug) && !vistos.has(p.slug) && typeof p.nome === 'string' && p.nome && p.preco > 0 && Array.isArray(p.tamanhos)
      && p.tamanhos.every((t) => TAMANHOS.includes(t)) && p.pacote in PACOTES && (!p.cor || p.cor in CORES) && (!p.foto || FOTO.test(p.foto)) && c.secoes.some((s) => s.id === p.secao);
    if (bom) vistos.add(p.slug);
    return bom;
  });
  return { ...c, produtos };
}
