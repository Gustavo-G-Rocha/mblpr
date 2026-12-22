// O que a pessoa faz no site, do jeito que ele está hoje: sem Pix, sem WhatsApp e sem planilha.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { emLotes, preparar } from './apoio.mjs';

const t = preparar();
const CASCAVEL = { c: 4104808, n: 'Cascavel', r: 45 };
const mensagem = (p) => p.inputValue('#conversa-texto');
/** Dentro da tela e acima das abas. */
const alcancavel = (p, seletor) => p.waitForFunction((s) => {
  const r = document.querySelector(s).getBoundingClientRect(), abas = document.querySelector('.abas');
  const chao = abas.checkVisibility() ? abas.getBoundingClientRect().top : innerHeight;
  return r.height > 0 && r.top >= 0 && r.bottom <= chao;
}, seletor);

test('escolher a cidade pelo teclado e levar a escolha para as outras páginas', async () => {
  const p = await t.abrir('/', { largura: 1366, altura: 768 });
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Pular para o conteúdo');
  await p.locator('#cidade-inicio').pressSequentially('sao jose');
  await p.getByRole('option').first().waitFor();
  assert.ok((await p.getByRole('option').count()) >= 2);
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Enter');
  const nome = await p.inputValue('#cidade-inicio');
  assert.match(nome, /^São José/);
  assert.equal(await p.locator('[data-resultado] .titulo').innerText(), `${nome} está no mapa.`);
  assert.equal(await p.locator('.etiqueta').innerText(), nome);
  await p.click('[data-participar]');
  assert.equal(await mensagem(p), `Oi, MBL Paraná! Sou de ${nome}. Quero participar do movimento. Como começo?`);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-participar')), true, 'o foco volta para o botão');
  await p.goto(`${t.site.url}/mail-club/`);
  assert.equal(await p.inputValue('#cidade-lista'), nome);
  assert.equal(await p.locator('[data-volta]').first().textContent(), nome.toLocaleUpperCase('pt-BR'));
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('a lista de cidades abre inteira à vista e por cima de tudo', async () => {
  await emLotes([360, 1024].flatMap((largura) => ['/', '/mail-club/', '/apoie/'].map((rota) => [rota, largura])), async ([rota, largura]) => {
    const p = await t.abrir(rota, { largura, altura: 740 });
    await p.locator('campo-cidade input').fill('Santa');
    await p.getByRole('option').nth(4).waitFor();
    await p.waitForFunction(() => [...document.querySelectorAll('[role="option"]')].every((li) => {
      const r = li.getBoundingClientRect();
      return li.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).catch(() => assert.fail(`${rota} em ${largura}px: há cidade coberta ou fora da tela`));
    await p.fechar();
  }, 3);
});

test('nenhum dos 399 nomes de cidade sai cortado no envelope do Mail Club', async () => {
  const cidades = JSON.parse(await readFile(new URL('../../src/data/cidades.json', import.meta.url), 'utf8')).map(([c, n, r]) => ({ c, n, r }));
  await emLotes([320, 360, 1024, 1366], async (largura) => {
    const p = await t.abrir('/mail-club/', { largura });
    const cortados = await p.evaluate((cidades) => {
      const campo = document.querySelector('#cidade-lista');
      return cidades.filter((detail) => {
        document.dispatchEvent(new CustomEvent('mblpr:cidade', { detail }));
        return campo.value !== detail.n || campo.scrollWidth > campo.clientWidth;
      }).map((c) => c.n);
    }, cidades);
    assert.deepEqual(cortados, [], `em ${largura}px`);
    await p.fechar();
  });
});

test('tocar numa pedra do mapa em tela baixa deixa os botões à vista', async () => {
  const p = await t.abrir('/', { largura: 360, altura: 640 });
  const { x, y } = await p.evaluate(() => { const r = document.querySelector('[data-c="4109401"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.touchscreen.tap(x, y);
  await p.getByText('Guarapuava está no mapa.').waitFor();
  await alcancavel(p, '[data-participar]');
  await alcancavel(p, '[data-compartilhar]');
  await p.click('[data-compartilhar]');
  const previa = p.locator('[data-previa]');
  await p.waitForFunction(() => document.querySelector('[data-previa]').naturalWidth === 1080);
  assert.equal(await previa.evaluate((i) => i.naturalHeight), 1920);
  assert.equal(await p.getAttribute('[data-baixar]', 'download'), 'mbl-parana-guarapuava.jpg');
  await p.click('#historia [data-fecha]');
  await p.click('[data-apagar]');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  assert.equal(await p.locator('.etiqueta').isVisible(), false);
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('entrar na lista do Mail Club: a mensagem sai pronta e vai para o Instagram do núcleo', async () => {
  const p = await t.abrir('/mail-club/', { cidade: CASCAVEL });
  await p.click('form [class*="botao"]');
  assert.equal(await p.locator('#conversa').getAttribute('open'), null, 'sem nome, não abre');
  await p.fill('#nome', '  Ana   Souza ');
  await p.getByText('R$ 36 a R$ 50').click();
  await p.click('form [class*="botao"]');
  const texto = 'Oi, MBL Paraná! Sou Ana Souza, de Cascavel. Quero entrar na lista de interesse do Mail Club. Por mês, eu pagaria de R$ 36 a R$ 50.';
  assert.equal(await mensagem(p), texto);
  const [aba] = await Promise.all([p.context().waitForEvent('page'), p.click('[data-acao]')]);
  await p.getByText('Mensagem copiada').waitFor();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), texto);
  assert.ok(p.fora.some((u) => u.startsWith('https://ig.me/m/mblparana')), p.fora.join());
  await aba.close();
  await p.fechar();
});

test('apoiar: cobra uma escolha, a araucária cresce e a gralha pousa', async () => {
  const p = await t.abrir('/apoie/');
  await p.click('form [class*="botao"]');
  await p.getByText('Marque pelo menos uma forma de ajudar.').waitFor();
  assert.equal(await p.evaluate(() => document.activeElement.name), 'formas');
  const vivas = () => p.locator('.arvore .viva').count();
  let antes = await vivas();
  for (const nome of ['Divulgar nas redes', 'Fazer arte ou vídeo', 'Dar carona', 'Ceder um espaço', 'Ajudar em evento', 'Escrever e revisar']) {
    await p.getByText(nome, { exact: true }).click();
    const agora = await vivas();
    assert.ok(agora >= antes, nome);
    antes = agora;
  }
  assert.ok(await p.locator('[data-arvore][data-cheia]').count());
  await p.fill('#nome', 'Ana');
  await p.click('form [class*="botao"]');
  assert.equal(await mensagem(p), 'Oi, MBL Paraná! Sou Ana. Quero apoiar o núcleo. Posso divulgar nas redes, fazer arte ou vídeo, dar carona, ceder um espaço, ajudar em evento e escrever e revisar textos.');
  assert.ok(await p.getByText('Aqui falta uma pedra').count(), 'sem chave, o site diz que o Pix não está ativo');
  assert.equal(await p.locator('[data-pix]').count(), 0);
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('loja: produto abre a loja oficial e a estampa vira mensagem', async () => {
  const p = await t.abrir('/loja/', { cidade: CASCAVEL });
  const links = await p.locator('.mureta a').evaluateAll((as) => as.map((a) => a.href));
  assert.ok(links.length >= 40 && links.every((l) => /^https:\/\/loja\.mbl\.org\.br\/.+utm_source=mblpr/.test(l)), links.find((l) => !l.includes('utm_source=mblpr')));
  const visiveis = () => p.locator('.mureta').first().locator('li:visible').count();
  assert.equal(await visiveis(), 6);
  await p.locator('[data-mais]:visible').first().click();
  assert.ok((await visiveis()) > 6);
  await p.getByRole('radio', { name: 'Araucária' }).check();
  await p.getByRole('radio', { name: 'Terra roxa' }).check();
  await p.getByRole('button', { name: 'Eu usaria essa' }).click();
  assert.equal(await mensagem(p), 'Oi, MBL Paraná! Das ideias de estampa do site, eu usaria a da araucária, na camiseta terra roxa.');
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('as abas levam a todas as páginas e a folha Mais abre e fecha', async () => {
  const p = await t.abrir('/');
  for (const [nome, titulo] of [['Loja', 'Loja do MBL'], ['Mail Club', 'Todo mês, uma carta do Paraná.'], ['Apoie', 'Apoie o núcleo do Paraná.'], ['Início', 'Paranaense de onde?']]) {
    await p.locator('.abas').getByText(nome, { exact: true }).click();
    await p.getByRole('heading', { level: 1, name: titulo }).waitFor();
    assert.equal((await p.locator('.abas [aria-current]').innerText()).trim(), nome);
  }
  await p.locator('.abas').getByText('Mais').click();
  assert.ok(await p.locator('#mais').isVisible());
  await p.touchscreen.tap(180, 40);
  await p.locator('#mais').waitFor({ state: 'hidden' });
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('sem JavaScript o conteúdo aparece e nenhum dado vai parar na URL', async () => {
  const p = await t.abrir('/mail-club/', { javaScriptEnabled: false });
  assert.ok((await p.locator('noscript').boundingBox()).height > 20, 'o aviso aparece');
  await p.fill('#nome', 'Ana');
  await p.click('form [class*="botao"]');
  await p.waitForTimeout(300);
  assert.equal(p.url(), `${t.site.url}/mail-club/`);
  await p.goto(`${t.site.url}/loja/`);
  assert.ok((await p.locator('.mureta li:visible').count()) >= 40, 'todas as peças à mostra');
  await p.fechar();
});
