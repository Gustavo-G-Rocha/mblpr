import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { filtrarCidades, normalizar } from '../src/lib/busca.ts';
import { regioes } from '../src/data/regioes.ts';
import { apoiar, interesseMailClub, participar, pedirGrupo, votarEstampa } from '../src/lib/mensagens.ts';
import { FORA, lerProdutos } from '../scripts/atualizar-loja.mjs';

const json = (arquivo) => JSON.parse(readFileSync(new URL(`../src/data/${arquivo}`, import.meta.url), 'utf8'));
const cidades = json('cidades.json').map(([c, n, r, x, y]) => ({ c, n, r, x, y }));
const mapa = json('mapa.json'), loja = json('loja.json');

test('são 399 cidades, sem repetição, todas dentro do mapa e numa das seis regiões', () => {
  assert.equal(cidades.length, 399);
  assert.equal(new Set(cidades.map((c) => c.c)).size, 399);
  assert.equal(new Set(cidades.map((c) => c.n)).size, 399);
  for (const c of cidades) {
    assert.ok(c.r >= 41 && c.r <= 46, c.n);
    assert.ok(c.x > 0 && c.x < mapa.w && c.y > 0 && c.y < mapa.h, c.n);
  }
  assert.deepEqual(new Set(mapa.cidades.map((c) => c.c)), new Set(cidades.map((c) => c.c)));
  assert.ok(mapa.cidades.every((c) => /^M[\d. -]+l/.test(c.d) && c.d.endsWith('z')));
});

test('cidades conhecidas caem na região certa e no lado certo do mapa', () => {
  const de = (n) => cidades.find((c) => c.n === n);
  for (const [n, r] of [['Curitiba', 41], ['Paranaguá', 41], ['Ponta Grossa', 42], ['Guarapuava', 42], ['Londrina', 43], ['Maringá', 44], ['Cascavel', 45], ['Foz do Iguaçu', 45], ['Francisco Beltrão', 46]]) assert.equal(de(n).r, r, n);
  assert.ok(de('Foz do Iguaçu').x < de('Curitiba').x);
  assert.ok(de('Londrina').y < de('Pato Branco').y);
});

test('a busca acha sem acento, por parte do nome e põe a melhor primeiro', () => {
  const nomes = (t, n) => filtrarCidades(cidades, t, n).map((c) => c.n);
  assert.equal(normalizar("  Pérola d'Oeste "), "perola d oeste");
  assert.equal(nomes('maringa')[0], 'Maringá');
  assert.equal(nomes('foz')[0], 'Foz do Iguaçu');
  assert.ok(nomes('pinhais').includes('São José dos Pinhais'));
  assert.equal(nomes('pinhais')[0], 'Pinhais');
  assert.equal(nomes("perola d'oeste")[0], "Pérola d'Oeste");
  assert.deepEqual(nomes('xyz'), []);
  assert.deepEqual(nomes('   '), []);
  assert.equal(nomes('a', 5).length, 5);
  for (const [termo, cidade] of [['mar', 'Maringá'], ['gua', 'Guarapuava'], ['sao', 'São José dos Pinhais'], ['camp', 'Campo Largo']]) assert.equal(nomes(termo, 5)[0], cidade, termo);
});

test('as mensagens saem em português correto com e sem dados', () => {
  assert.equal(participar(), 'Oi, MBL Paraná! Quero participar do movimento. Como começo?');
  assert.equal(participar('Cascavel'), 'Oi, MBL Paraná! Sou de Cascavel. Quero participar do movimento. Como começo?');
  assert.equal(interesseMailClub({ nome: ' Ana  Souza ', cidade: 'Londrina', faixa: 'até R$ 35' }), 'Oi, MBL Paraná! Sou Ana Souza, de Londrina. Quero entrar na lista de interesse do Mail Club. Por mês, eu pagaria até R$ 35.');
  assert.equal(interesseMailClub({ nome: 'Ana', cidade: '', faixa: '' }), 'Oi, MBL Paraná! Sou Ana. Quero entrar na lista de interesse do Mail Club.');
  assert.equal(apoiar({ nome: 'Ana', cidade: 'Ipiranga', formas: ['dar carona', 'ceder um espaço', 'ajudar em evento'], detalhe: 'tenho uma sala' }), 'Oi, MBL Paraná! Sou Ana, de Ipiranga. Quero apoiar o núcleo. Posso dar carona, ceder um espaço e ajudar em evento. Tenho uma sala.');
  assert.equal(pedirGrupo({ nome: 'Ana', cidade: 'Cascavel', de: regioes.find((r) => r.id === 45).de }), 'Oi, MBL Paraná! Sou Ana, de Cascavel. Quero entrar no grupo de WhatsApp do Oeste.');
  assert.equal(votarEstampa('da araucária', 'branca'), 'Oi, MBL Paraná! Das ideias de estampa do site, eu usaria a da araucária, na camiseta branca.');
});

test('todo produto tem nome, preço e seção', () => {
  const secoes = new Set(loja.secoes.map((s) => s.id));
  assert.ok(loja.produtos.length >= 20);
  assert.equal(new Set(loja.produtos.map((p) => p.slug)).size, loja.produtos.length);
  for (const p of loja.produtos) {
    assert.ok(p.nome && p.preco > 0 && secoes.has(p.secao), p.slug);
  }
});

test('nenhum material de campanha entra na vitrine', () => {
  const texto = JSON.stringify(loja).toLowerCase();
  for (const termo of ['votei', 'renan-presd', 'quem-e-renan', 'paving-the-way', 'prendeu-matou']) assert.ok(!texto.includes(termo), termo);
  for (const p of loja.produtos) assert.ok(!FORA[p.slug], `${p.slug}: ${FORA[p.slug]}`);
});

test('o endereço que a loja manda não consegue levar o link para outro lugar', () => {
  const pagina = (url) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', name: 'Boné', offers: { url, price: '10', availability: 'http://schema.org/InStock' } })}</script>`;
  assert.equal(lerProdutos(pagina('https://loja.mbl.org.br/produtos/bone-mbl_1/?variant=2'))[0].slug, 'bone-mbl_1');
  for (const ruim of ['..\\..\\fora', '../fora', '%2e%2e%5cfora', '']) assert.equal(lerProdutos(pagina(`https://loja.mbl.org.br/produtos/${ruim}`)).length, 0, ruim);
});

test('nada é inventado no lugar do que o núcleo não informou', () => {
  const config = readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
  assert.ok(!/pix@(mbl\.org\.br|partidomissao)/i.test(config), 'a chave do Pix do núcleo não pode ser a do nacional nem a do partido');
});
