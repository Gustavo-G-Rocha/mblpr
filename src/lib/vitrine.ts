// HTML das peças. A página montada e a atualizada no navegador usam as mesmas funções.
import { corDaPeca, reais, type Catalogo, type Produto } from './catalogo';
import { u } from './url';

export const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const enderecoDaFoto = (foto: string) => (foto.startsWith('data:') ? foto : u(`/${foto}`));
/** A foto da peça ou, sem ela, um quadrado colorido. */
export const figura = (p: Produto, i: number, classe = 'peca', estilo = '') => (p.foto
  ? `<img class="${classe}" src="${esc(enderecoDaFoto(p.foto))}" alt="" width="640" height="640" loading="lazy" decoding="async" style="${estilo}">`
  : `<span class="${classe}" style="--cor:${corDaPeca(p, i)};${estilo}"></span>`);

const texto = (p: Produto, detalhe: boolean) => `<span class="texto"><span class="nome">${esc(p.nome)}</span>${detalhe && p.detalhe ? `<span class="detalhe">${esc(p.detalhe)}</span>` : ''}<span class="preco">${p.esgotado ? 'Esgotado' : reais(p.preco)}</span></span>`;
const ligar = (p: Produto) => `href="${u('/loja/')}#peca-${p.slug}" data-peca="${p.slug}"`;

export const daSecao = (c: Catalogo, secao: string) => c.produtos.filter((p) => p.secao === secao);
export const mureta = (itens: Produto[]) => itens.map((p, i) => `<li id="peca-${p.slug}"><a ${ligar(p)}>${figura(p, i)}${texto(p, true)}</a></li>`).join('');

export const destaques = (c: Catalogo) => c.produtos.filter((p) => p.destaque && !p.esgotado).slice(0, 12);
const PEQUENO = /pin|caneca|chaveiro|pingente/i;
const largura = (p: Produto) => (p.tamanhos.length ? 13.5 : PEQUENO.test(p.nome) ? 8.5 : 10.5);
export const prateleira = (itens: Produto[]) => itens.map((p, i) => `<li style="--i:${i + 1}"><a ${ligar(p)}>${figura(p, i, 'peca', `--l:${largura(p)}rem`)}${texto(p, false)}</a></li>`).join('');
