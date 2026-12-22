// Copia o catálogo público da loja oficial (loja.mbl.org.br) para src/data/loja.json. Rode com: npm run loja
// Lê só as páginas de categoria, liberadas no robots.txt, com no máximo 4 pedidos por vez.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const LOJA = 'https://loja.mbl.org.br';
const ARQUIVO = 'src/data/loja.json';
const REVISTAS = 4; // só as edições mais novas; o arquivo completo fica na loja oficial

/**
 * O que fica fora da vitrine do Paraná, com o motivo.
 * Peça de campanha não entra: a Lei 9.504/97 (art. 57-C) proíbe propaganda eleitoral em site de pessoa jurídica.
 */
export const FORA = {
  'eu-votei-no-renan': 'peça de campanha',
  'funko-renan-presd': 'peça de campanha',
  'quem-e-renan-santos': 'biografia de candidato',
  'jersey-mbl-paving-the-way': 'número de partido',
  'camiseta-prendeu-matou': 'lema de campanha',
  'camiseta-prendeu-matou-preta': 'lema de campanha',
  'cartela-mbl-since-mmxiv': 'traz lema de campanha',
  'camiseta-eu_nem_sei_atirar': 'caricatura de pessoa',
  'kimoshito-3d': 'caricatura de pessoa',
  'kit-leve-pocos-5z4vr': 'a loja não diz o que vem no kit',
  'pre-venda-camiseta-decisao-ilegal-nao-se-cumpre': 'pré-venda',
  'camisa-limao-rosa': 'só tem foto de anúncio',
  'chaveiro-limao-rosa-dglir': 'só tem foto de anúncio',
};

/** Ordem importa: o produto fica na primeira seção em que aparecer. */
const SECOES = [
  { id: 'livros', nome: 'Livros', caminhos: ['valete/livros'] },
  { id: 'revistas', nome: 'Revista Valete', caminhos: ['valete/revistas-valete'] },
  { id: 'vestir', nome: 'Vestir', caminhos: ['vestuario', 'limao-rosa'] },
  { id: 'acessorios', nome: 'Acessórios', caminhos: ['acessorios'] },
];
/** Ordem em que as seções aparecem no site. */
const VITRINE = ['vestir', 'acessorios', 'livros', 'revistas'];
/** Bonés e meias aparecem em "acessórios" na loja; ficam lá mesmo que também estejam em vestuário. */
const E_ACESSORIO = /(?<!\p{L})(bon[eé]|meia|chaveiro|caneca|cord[aã]o|pin|pingente|garrafa|dog tag|colar)(?!\p{L})/iu;

const entidades = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
export const decodificar = (t) => t
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&([a-z]+);/gi, (m, n) => entidades[n.toLowerCase()] ?? m);

/** Lê os produtos do JSON-LD de uma página de categoria. */
export function lerProdutos(html) {
  const saida = [];
  for (const [, bruto] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let d;
    try { d = JSON.parse(bruto); } catch { continue; }
    if (d['@type'] !== 'Product' || !d.offers?.url) continue;
    const slug = d.offers.url.match(/\/produtos\/([\w-]+)\/?(?:[?#]|$)/)?.[1]; // vira endereço no site: só letra, número e traço
    const preco = Number(d.offers.price);
    if (!slug || !(preco > 0)) continue;
    saida.push({ slug, nome: decodificar(d.name), preco, estoque: /InStock$/.test(d.offers.availability ?? '') });
  }
  return saida;
}

const SIGLAS = new Set(['MBL', 'STF', 'II', 'III', 'IV']);
const caixa = (t) => t.replace(/\p{Lu}[\p{Lu}!]+/gu, (p) => (SIGLAS.has(p) ? p : p[0] + p.slice(1).toLowerCase())).replace(/(?<=\S )(E|De|Da|Do|Dos|Das|Ao|O|A)(?= )/g, (p) => p.toLowerCase());

/** "Boné - Limão Rosa Gradiente" vira nome limpo; em livro e revista, o que vem depois do traço vira detalhe. */
export function arrumarNome(bruto, secao) {
  const partes = bruto.replace(/["“”*]/g, '').replace(/\s+/g, ' ').trim().split(/\s+[-–—]\s+/).map(caixa);
  const [cabeca, ...resto] = partes;
  const detalhe = resto.join(', ').trim();
  if (secao === 'revistas') return { nome: cabeca.replace(/^Revista\s+/i, ''), detalhe };
  if (secao === 'livros') return { nome: cabeca.length > 70 ? cabeca.split(':')[0] : cabeca, detalhe: detalhe.replace(/ com tradução de .*/i, '') };
  return { nome: partes.join(' ').replace(/^(Camiseta|Boné):\s*/i, '$1 '), detalhe: '' };
}

async function buscar(url, tentativas = 2) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'mblpr-catalogo/1.0' }, signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) {
      if (i >= tentativas) throw new Error(`${url}: ${e.message}`);
      await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
    }
  }
}

async function emLotes(itens, n, fn) {
  const fila = [...itens.entries()], saida = [];
  await Promise.all(Array.from({ length: n }, async () => {
    for (let item = fila.shift(); item; item = fila.shift()) saida[item[0]] = await fn(item[1]);
  }));
  return saida;
}

async function categoria(caminho) {
  const achados = [];
  for (let p = 1; p <= 8; p++) {
    const r = await buscar(p === 1 ? `${LOJA}/${caminho}/` : `${LOJA}/${caminho}/page/${p}/`);
    const novos = r ? lerProdutos(await r.text()).filter((x) => !achados.some((y) => y.slug === x.slug)) : [];
    if (!novos.length) break;
    achados.push(...novos);
  }
  return achados;
}

async function principal() {
  const caminhos = SECOES.flatMap((s) => s.caminhos.map((c) => ({ secao: s.id, c })));
  const paginas = await emLotes(caminhos, 4, async ({ secao, c }) => ({ secao, itens: await categoria(c) }));
  const vazia = paginas.findIndex((p) => !p.itens.length);
  if (vazia >= 0) throw new Error(`A categoria ${caminhos[vazia].c} veio sem produto. A loja pode ter mudado de endereço ou de formato; nada foi alterado. Se a categoria acabou, tire de SECOES.`);
  const vistos = new Map();
  for (const { secao, itens } of paginas) for (const p of itens) {
    if (vistos.has(p.slug) || !p.estoque || FORA[p.slug]) continue;
    const onde = secao === 'vestir' && E_ACESSORIO.test(p.nome) ? 'acessorios' : secao;
    vistos.set(p.slug, { ...p, ...arrumarNome(p.nome, onde), secao: onde });
  }
  const edicao = (p) => Number(p.nome.match(/(\d+)/)?.[1] ?? 0);
  const todos = [...vistos.values()];
  const revistas = todos.filter((p) => p.secao === 'revistas').sort((a, b) => edicao(b) - edicao(a)).slice(0, REVISTAS);
  const produtos = [...todos.filter((p) => p.secao !== 'revistas'), ...revistas].sort((a, b) => VITRINE.indexOf(a.secao) - VITRINE.indexOf(b.secao));
  if (produtos.length < 20) throw new Error(`Só ${produtos.length} produtos lidos. A loja pode ter mudado de formato; nada foi alterado.`);

  const antigos = existsSync(ARQUIVO) ? new Set(JSON.parse(readFileSync(ARQUIVO, 'utf8')).produtos.map((p) => p.slug)) : new Set();
  const novos = produtos.filter((p) => !antigos.has(p.slug));

  const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  writeFileSync(ARQUIVO, JSON.stringify({
    conferidoEm: hoje,
    secoes: VITRINE.map((id) => SECOES.find((s) => s.id === id)).map(({ id, nome }) => ({ id, nome })).filter((s) => produtos.some((p) => p.secao === s.id)),
    produtos: produtos.map(({ slug, nome, detalhe, preco, secao }) => ({ slug, nome, ...(detalhe && { detalhe }), preco, secao })),
  }, null, 1) + '\n');
  const porSecao = Object.groupBy(produtos, (p) => p.secao);
  console.log(`${produtos.length} produtos em ${hoje}:`, Object.entries(porSecao).map(([k, v]) => `${k} ${v.length}`).join(', '));
  if (novos.length) console.log(`\nNovos na vitrine. Antes de publicar, veja se algum é peça de campanha. Se for, ponha o endereço em FORA e rode de novo:\n${novos.map((p) => `  ${p.nome}: ${LOJA}/produtos/${p.slug}/`).join('\n')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal().catch((e) => { console.error(e.message); process.exit(1); });
