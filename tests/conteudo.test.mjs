import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { filtrarCidades, normalizar } from '../src/lib/busca.ts';
import { regioes } from '../src/data/regioes.ts';
import { apoiar, interesseMailClub, participar, pedido, pedirGrupo, votarEstampa } from '../src/lib/mensagens.ts';
import { criarSlug, lerPreco, sanear } from '../src/lib/catalogo.ts';
import { calcularFrete, formatarCep, pesoCobrado } from '../src/lib/frete.ts';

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

test('todo produto do catálogo passa na conferência, e o defeituoso fica de fora', () => {
  assert.ok(loja.produtos.length >= 20);
  assert.equal(sanear(loja).produtos.length, loja.produtos.length);
  const bom = loja.produtos[0], com = (mudanca) => sanear({ ...loja, produtos: [{ ...bom, ...mudanca }] }).produtos.length;
  assert.equal(com({}), 1);
  for (const ruim of [{ slug: '../x' }, { slug: 'a"b' }, { nome: '' }, { preco: -1 }, { tamanhos: ['<b>'] }, { pacote: 'geladeira' }, { cor: 'red' }, { secao: 'nada' }, { foto: 'https://fora.invalid/x.jpg' }, { foto: 'javascript:alert(1)' }]) assert.equal(com(ruim), 0, JSON.stringify(ruim));
  assert.equal(sanear({ ...loja, produtos: [bom, bom] }).produtos.length, 1);
  for (const nada of [null, [], {}, 'x']) assert.equal(sanear(nada), null);
});

test('preço e endereço da peça em português', () => {
  for (const [t, v] of [['129,90', 129.9], ['R$ 1.234,56', 1234.56], ['89.90', 89.9], ['1.500', 1500], ['30', 30]]) assert.equal(lerPreco(t), v, t);
  for (const t of ['', 'abc', '-3', '1,2,3', '12,345']) assert.ok(Number.isNaN(lerPreco(t)), t);
  assert.equal(criarSlug('Boné Araucária!', ['bone-araucaria']), 'bone-araucaria-2');
  assert.equal(criarSlug('???', []), 'peca');
});

test('o frete sobe com a distância e com o pacote, e é sempre o mesmo para o mesmo CEP', () => {
  const pac = (cep, ...p) => calcularFrete(cep, p.length ? p : ['camiseta'])?.opcoes[0].preco;
  const caminho = ['80010-000', '84010-000', '01001-000', '85801-000', '40010-000', '69005-000'].map((c) => pac(c));
  assert.deepEqual(caminho, [...caminho].sort((a, b) => a - b), caminho.join());
  assert.equal(new Set(caminho).size, caminho.length);
  assert.equal(caminho[0], 18.5);
  assert.ok(pac('85801-000', 'moletom') > pac('85801-000'));
  assert.ok(pac('85801-000', ...Array(60).fill('moletom')) > 100, 'pedido grande vira mais de uma caixa');
  assert.ok(pesoCobrado(['moletom']) > 0.8, 'moletom paga pelo volume');
  for (const [cep, cidade] of [['85801000', 'Cascavel'], ['85851-000', 'Foz do Iguaçu'], ['87013-000', 'Maringá'], ['83203-000', 'Paranaguá'], ['86010-000', 'Londrina']]) assert.equal(calcularFrete(cep, ['camiseta']).cidade, cidade);
  const [p, s] = calcularFrete('85801-000', ['camiseta']).opcoes;
  assert.ok(s.preco > p.preco && s.dias < p.dias);
  for (const ruim of ['', '8580', '00000-000', '10000-000']) assert.equal(calcularFrete(ruim, ['camiseta']), null, ruim);
  assert.equal(calcularFrete('85801-000', []), null);
  assert.equal(formatarCep('85801000999'), '85801-000');
});

test('o pedido sai com uma linha por peça e o total', () => {
  const t = pedido({ nome: 'Ana', cep: '85801-000', frete: { id: 'PAC', preco: 22 }, itens: [{ nome: 'Camiseta', tamanho: 'M', qtd: 2, preco: 129.9 }, { nome: 'Pin', tamanho: '', qtd: 1, preco: 9.99 }] }).replace(/\u00a0/g, ' ');
  assert.equal(t, 'Oi, MBL Paraná! Sou Ana. Quero fazer este pedido:\n2 x Camiseta, tamanho M: R$ 259,80\n1 x Pin: R$ 9,99\nFrete estimado por PAC para o CEP 85801-000: R$ 22,00\nTotal estimado: R$ 291,79\nTem em estoque? Como eu pago?');
});

test('nenhum material de campanha entra na vitrine', () => {
  const texto = JSON.stringify(loja).toLowerCase();
  for (const termo of ['votei', 'renan-presd', 'quem-e-renan', 'paving-the-way', 'prendeu-matou']) assert.ok(!texto.includes(termo), termo);
});

test('nada é inventado no lugar do que o núcleo não informou', () => {
  const config = readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
  assert.ok(!/pix@(mbl\.org\.br|partidomissao)/i.test(config), 'a chave do Pix do núcleo não pode ser a do nacional nem a do partido');
});
