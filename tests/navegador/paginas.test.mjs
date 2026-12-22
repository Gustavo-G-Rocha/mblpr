// Todas as páginas em seis tamanhos de tela: sem sobra lateral, sem erro, acessíveis e com as animações de rolagem vivas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { emLotes, preparar } from './apoio.mjs';

const ROTAS = ['/', '/loja/', '/mail-club/', '/apoie/', '/movimento/', '/privacidade/', '/admin/', '/nao-existe/'];
// cada página abre uma vez por tipo de aparelho e muda de tamanho, em vez de carregar de novo a cada medida
const APARELHOS = [[[360, 740], [390, 844], [768, 1024], [844, 390]], [[1366, 768], [1920, 1080]]];
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = preparar();

/** Roda dentro da página. */
async function examinar() {
  for (const i of document.querySelectorAll('img[loading=lazy]')) i.loading = 'eager';
  await Promise.all([...document.images].filter((i) => i.getAttribute('src')).map((i) => i.decode().catch(() => 0)));
  const visivel = (e) => e.checkVisibility() && e.getClientRects().length > 0;
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  return {
    sobra: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
    titulo: document.title, descricao: document.querySelector('meta[name=description]')?.content.length ?? 0,
    noindex: Boolean(document.querySelector('meta[name=robots][content=noindex]')),
    quebradas: [...document.images].filter((i) => i.getAttribute('src') && i.complete && !i.naturalWidth).map((i) => i.src),
    repetidos: ids.filter((id, i) => ids.indexOf(id) !== i),
    pequenos: [...document.querySelectorAll('button, .botao, nav a, summary, .escolha, .redes a')].filter(visivel)
      .map((e) => [e.textContent.trim() || e.getAttribute('aria-label'), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 40).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`),
    links: [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, nova: a.target === '_blank', rel: a.rel })),
  };
}

test('cada página abre inteira em cada tela', async () => {
  const casos = ROTAS.flatMap((rota) => APARELHOS.map((telas) => [rota, telas]));
  const problemas = [], internos = new Set();
  await emLotes(casos, async ([rota, telas]) => {
    const p = await t.abrir(rota, { largura: telas[0][0], altura: telas[0][1] });
    const anotar = (ruim, texto) => ruim && problemas.push(`${rota} ${telas[0][0]}: ${texto}`);
    anotar(p.codigo !== (rota === '/nao-existe/' ? 404 : 200), `resposta ${p.codigo}`);
    for (const [width, height] of telas) {
      await p.setViewportSize({ width, height });
      const r = await p.evaluate(examinar);
      anotar(r.sobra > 0, `sobra lateral de ${r.sobra}px em ${width}`);
      anotar(r.h1 !== 1, `${r.h1} títulos principais`);
      anotar(!r.titulo.includes('MBL Paraná') || r.descricao < 50, 'título ou descrição faltando');
      anotar(r.quebradas.length, `imagem quebrada: ${r.quebradas}`);
      anotar(r.repetidos.length, `id repetido: ${r.repetidos}`);
      anotar(r.pequenos.length, `alvo de toque pequeno em ${width}: ${r.pequenos}`);
      for (const l of r.links) {
        if (l.href.startsWith(t.site.url)) internos.add(l.href);
        else anotar(!l.nova || !l.rel.includes('noopener'), `link externo sem noopener: ${l.href}`);
      }
    }
    anotar(p.erros.length, p.erros.join(' | '));
    anotar(p.fora.length, `pediu algo a terceiros: ${p.fora}`);
    await p.fechar();
  }, 3);
  assert.deepEqual(problemas, []);

  // todo link interno chega a uma página que existe, sem redirecionar, e a âncora está lá
  const paginas = new Map();
  for (const link of internos) {
    const [url, ancora] = link.split('#');
    if (!paginas.has(url)) paginas.set(url, await fetch(url, { redirect: 'manual' }).then(async (r) => [r.status, await r.text()]));
    const [codigo, html] = paginas.get(url);
    if (url.endsWith('/nao-existe/')) continue; // a própria 404
    assert.equal(codigo, 200, link);
    if (ancora) assert.ok(html.includes(`id="${ancora}"`), `âncora perdida: ${link}`);
  }
  assert.ok(internos.size > 8);
});

// além da página como abre: a lista de cidades (com e sem resultado), as folhas, o erro e as pedras marcadas
const buscar = (termo) => async (p) => { await p.locator('campo-cidade input').first().fill(termo); await p.getByRole('option').first().waitFor(); };
const MEXIDAS = [
  ['/', buscar('santa')], ['/mail-club/', buscar('xyz')],
  ['/', (p) => p.locator('.abas button').click(), 390],
  ['/movimento/', (p) => p.locator('[data-participar]').first().click()],
  ['/', (p) => p.locator('.pino').first().click()],
  ['/loja/', (p) => p.locator('[data-peca="camiseta-mbl-crew"]').click()],
  ['/loja/', async (p) => {
    await p.locator('[data-peca="camiseta-mbl-crew"]').click();
    await p.locator('#peca').getByText('M', { exact: true }).click();
    await p.getByRole('button', { name: 'Pôr no carrinho' }).click();
    await p.locator('[data-abrir-carrinho]').click();
    await p.fill('#cep', '85801-000');
  }],
  ['/admin/', (p) => p.locator('[data-novo]:enabled').click()],
  ['/apoie/', async (p) => { await p.getByRole('button', { name: 'Avisar o núcleo' }).click(); }],
  ['/apoie/', async (p) => { await p.getByText('Dar carona').click(); await p.getByText('Ajudar em evento').click(); }],
];

test('nenhuma falha de acessibilidade que o axe saiba achar, na página fechada e mexida', async () => {
  const casos = ROTAS.flatMap((r) => [[r, 390], [r, 1366]]).concat(MEXIDAS.flatMap(([r, mexer, so]) => (so ? [so] : [390, 1366]).map((l) => [r, l, mexer])));
  const achados = await emLotes(casos, async ([rota, largura, mexer]) => {
    const p = await t.abrir(rota, { largura });
    await mexer?.(p);
    await p.evaluate(axe);
    const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then((x) => x.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' , ')}`)));
    await p.fechar();
    return r.map((v) => `${rota} ${largura}${mexer ? ' mexida' : ''}: ${v}`);
  });
  assert.deepEqual(achados.flat(), []);
});

test('as animações de rolagem funcionam no site publicado e terminam no fim da página', async () => {
  const contar = () => document.getAnimations().filter((a) => a.timeline && !(a.timeline instanceof DocumentTimeline)).length;
  await emLotes([['/', 9], ['/loja/', 1], ['/movimento/', 2], ['/apoie/', 1]], async ([rota, minimo]) => {
    const p = await t.abrir(rota, { movimento: 'no-preference' });
    assert.ok(await p.evaluate(contar) >= minimo, `${rota}: ${await p.evaluate(contar)} animações ligadas à rolagem`);
    await p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }));
    await p.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.marca img:last-child')).maskSize) > 117, null, { timeout: 4000 });
    await p.fechar();
  });
});

test('na troca de página, o envelope passa por baixo da barra que fica presa na tela', async () => {
  await emLotes([[390, 'abas', '.abas'], [1366, 'cabecalho', 'header nav']], async ([largura, barra, menu]) => {
    const p = await t.abrir('/', { largura, movimento: 'no-preference' });
    await p.addInitScript(() => addEventListener('pagereveal', (e) => e.viewTransition?.ready.then(() => {
      const altura = (peca) => Number(getComputedStyle(document.documentElement, `::view-transition-group(${peca})`).zIndex) || 0;
      window.camadas = { abas: altura('abas'), cabecalho: altura('cabecalho'), envelope: altura('envelope') };
    })));
    await p.locator(menu).getByText('Mail Club', { exact: true }).click();
    const camadas = await (await p.waitForFunction(() => window.camadas)).jsonValue();
    assert.ok(camadas[barra] > camadas.envelope, `${barra}: ${JSON.stringify(camadas)}`);
    await p.fechar();
  });
});

test('na troca de aba a página entra pelo lado certo, o cabeçalho fica parado e um toque no meio não se perde', async () => {
  const p = await t.abrir('/', { movimento: 'no-preference' });
  await p.addInitScript(() => addEventListener('pagereveal', ({ viewTransition: v }) => v?.ready.then(() => {
    window.troca = { tipos: [...v.types], pecas: document.getAnimations().map((a) => a.effect?.pseudoElement) };
  })));
  const tocar = async (nome) => { const r = await p.locator('.abas').getByText(nome, { exact: true }).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
  const troca = async (rota) => { await p.waitForURL(`**${rota}`); return (await p.waitForFunction(() => window.troca)).jsonValue(); };
  assert.equal(await p.locator('[data-mapa].pronto').count(), 0, 'na primeira visita, a calçada assenta');
  await tocar('Loja');
  const ida = await troca('/loja/');
  assert.deepEqual(ida.tipos, ['adiante']);
  assert.ok(ida.pecas.includes('::view-transition-group(cabecalho)'), ida.pecas.join());
  await tocar('Mail Club'); // com a página ainda entrando
  assert.deepEqual((await troca('/mail-club/')).tipos, ['adiante']);
  await tocar('Início');
  assert.deepEqual((await troca('/')).tipos, ['atras']);
  assert.equal(await p.locator('[data-mapa].pronto').count(), 1, 'na volta, o mapa já está montado');
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('quem chega por âncora já entra na seção, sem ver a página correr', async () => {
  const p = await t.abrir('/', { movimento: 'no-preference' });
  await p.addInitScript(() => addEventListener('pagereveal', ({ viewTransition: v }) => v?.ready.then(() => { window.entrou = [scrollY]; })));
  await p.locator('.abas').getByText('Mais').tap();
  await p.locator('#mais').getByText('Como entrar no movimento').tap();
  const [y] = await (await p.waitForFunction(() => window.entrou)).jsonValue();
  await p.waitForFunction(() => document.documentElement.classList.contains('suave'));
  await p.waitForTimeout(400);
  assert.ok(y > 500 && Math.abs(await p.evaluate(() => scrollY) - y) < 4, `entrou em ${y} e parou em ${await p.evaluate(() => scrollY)}`);
  await p.fechar();
});

test('na loja, a peça espera no alto e cai na mureta quando aparece', async () => {
  const p = await t.abrir('/loja/', { movimento: 'no-preference' });
  const peca = p.locator('.mureta li').nth(4), altura = () => peca.locator('.peca').evaluate((i) => getComputedStyle(i).translate);
  assert.notEqual(await altura(), 'none');
  await peca.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForFunction((i) => getComputedStyle(i).translate === 'none' && !i.getAnimations().length, await peca.locator('.peca').elementHandle());
  await p.fechar();
});

test('quem pede menos movimento recebe a página pronta e parada', async () => {
  const p = await t.abrir('/', { movimento: 'reduce' });
  await p.waitForTimeout(2200); // o convite do mapa começaria em 1,7 s
  const r = await p.evaluate(() => ({ vivas: document.getAnimations().filter((a) => a.playState === 'running').length, etiqueta: document.querySelector('.etiqueta').hidden, copa: [...document.querySelectorAll('.arvore [data-nivel]')].every((e) => getComputedStyle(e).opacity === '1') }));
  assert.deepEqual(r, { vivas: 0, etiqueta: true, copa: true });
  await p.fechar();
});
