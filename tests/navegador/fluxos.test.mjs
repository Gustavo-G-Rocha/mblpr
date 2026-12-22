// O que a pessoa faz no site enquanto o núcleo não preencheu Pix, WhatsApp nem planilha (config-vazia.ts).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { emLotes, preparar } from './apoio.mjs';

const ler = async (arquivo) => JSON.parse(await readFile(new URL(`../../src/data/${arquivo}`, import.meta.url), 'utf8'));
const { produtos } = await ler('loja.json');
const cidades = (await ler('cidades.json')).map(([c, n, r]) => ({ c, n, r }));
const t = preparar('tests/navegador/config-vazia.ts');
const CASCAVEL = { c: 4104808, n: 'Cascavel', r: 45 };
const mensagem = (p) => p.inputValue('#conversa-texto');
const guardada = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mblpr:cidade'))?.n ?? null);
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
  await p.locator('#cidade-inicio').fill('mar');
  await p.getByText('Há mais. Continue digitando.').waitFor();
  assert.match(await p.getByRole('option').first().innerText(), /^Maringá/);
  await p.locator('#cidade-inicio').fill('');
  await p.locator('#cidade-inicio').pressSequentially('sao jose');
  await p.getByRole('option', { name: 'São José' }).first().waitFor();
  assert.ok((await p.getByRole('option').count()) >= 2);
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Enter');
  const nome = await p.inputValue('#cidade-inicio');
  assert.match(nome, /^São José/);
  assert.equal(await p.locator('[data-resultado] .titulo').innerText(), `${nome} está no mapa.`);
  assert.equal(await p.locator('.etiqueta').innerText(), nome);
  await p.click('.acoes [data-grupo]');
  assert.equal(await p.inputValue('#cidade-grupo'), nome, 'a cidade já vem preenchida');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.activeElement.matches('.acoes [data-grupo]')), true, 'o foco volta para o botão');
  await p.goto(`${t.site.url}/mail-club/`);
  assert.equal(await p.inputValue('#cidade-lista'), nome);
  assert.equal(await p.locator('[data-volta]').first().textContent(), nome.toLocaleUpperCase('pt-BR'));
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('a lista de cidades abre inteira à vista e por cima de tudo', async () => {
  await emLotes([360, 1024].flatMap((largura) => ['/', '/mail-club/', '/apoie/'].map((rota) => [rota, largura])), async ([rota, largura]) => {
    const p = await t.abrir(rota, { largura, altura: 740 });
    await p.locator('campo-cidade input').first().fill('Santa');
    await p.getByRole('option').nth(4).waitFor();
    await p.waitForFunction(() => [...document.querySelectorAll('[role="option"]')].every((li) => {
      const r = li.getBoundingClientRect();
      return li.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).catch(() => assert.fail(`${rota} em ${largura}px: há cidade coberta ou fora da tela`));
    await p.fechar();
  }, 3);
});

test('nenhum dos 399 nomes de cidade sai cortado no envelope do Mail Club nem no título de O movimento', async () => {
  const telas = [320, 360, 1024, 1366].map((l) => ['/mail-club/', '#cidade-lista', l]).concat([320, 360, 390, 430, 1024].map((l) => ['/movimento/', 'h1', l]));
  await emLotes(telas, async ([rota, onde, largura]) => {
    const p = await t.abrir(rota, { largura });
    const cortados = await p.evaluate(([cidades, onde]) => {
      const e = document.querySelector(onde);
      return cidades.filter((detail) => {
        document.dispatchEvent(new CustomEvent('mblpr:cidade', { detail }));
        return !(e.value ?? e.textContent).includes(detail.n) || e.scrollWidth > e.clientWidth;
      }).map((c) => c.n);
    }, [cidades, onde]);
    assert.deepEqual(cortados, [], `${rota} em ${largura}px`);
    await p.fechar();
  });
});

test('campo de cidade: Tab leva a destacada, apagar o nome tira a cidade do aparelho', async () => {
  const p = await t.abrir('/apoie/', { largura: 1366, altura: 768 });
  const campo = p.locator('#cidade-apoie');
  await campo.pressSequentially('sao jose');
  await p.getByRole('option').nth(1).waitFor();
  await p.keyboard.press('ArrowDown');
  const nome = await p.locator('[role="option"][aria-selected="true"] b').innerText();
  await p.keyboard.press('Tab');
  assert.equal(await campo.inputValue(), nome);
  assert.equal(await guardada(p), nome);
  assert.notEqual(await p.evaluate(() => document.activeElement.id), 'cidade-apoie', 'o Tab segue adiante');
  await campo.fill('');
  await p.locator('#nome').focus();
  assert.equal(await guardada(p), null);
  await p.fechar();
});

test('campo de cidade: o que foi digitado antes de o script chegar fica, e rede que cai e volta não trava a busca', async () => {
  const p = await t.abrir('/privacidade/');
  let soltar;
  const espera = new Promise((ok) => { soltar = ok; });
  await p.route('**/CampoCidade*.js', async (r) => { await espera; await r.continue(); });
  await p.route('**/cidades*.json', (r) => r.abort());
  await p.goto(`${t.site.url}/`, { waitUntil: 'commit' });
  await p.locator('#cidade-inicio').pressSequentially('casc');
  soltar();
  await p.getByText('A lista de cidades não carregou.').first().waitFor();
  assert.equal(await p.inputValue('#cidade-inicio'), 'casc');
  await p.unroute('**/cidades*.json');
  await p.keyboard.type('a');
  await p.getByRole('option', { name: 'Cascavel' }).click();
  assert.equal(await guardada(p), 'Cascavel');
  await p.fechar();
});

test('no mapa, rolar a página não escolhe cidade; segurar, mirar e soltar escolhe', async () => {
  const p = await t.abrir('/', { altura: 740 });
  const cdp = await p.context().newCDPSession(p);
  const dedo = (type, ...pontos) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pontos.map(([x, y]) => ({ x, y })) });
  const centro = async (nome) => p.evaluate((c) => { const r = document.querySelector(`[data-c="${c}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, cidades.find((c) => c.n === nome).c);
  // a página precisa estar parada: um toque durante a rolagem só serve para frear
  const centralizar = async () => {
    // o evento de rolagem sai junto com o quadro, que atrasa em máquina ocupada: a contagem começa depois dele
    const parou = () => p.waitForFunction(() => new Promise((ok) => requestAnimationFrame(() => { const y = scrollY; setTimeout(() => ok(scrollY === y), 300); })));
    await parou();
    await p.evaluate(() => document.querySelector('[data-mapa]').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await parou();
  };
  await centralizar();
  const antes = await p.evaluate(() => scrollY), [x, y] = await centro('Guarapuava');
  await dedo('touchStart', [x, y]);
  for (let i = 1; i <= 8; i++) await dedo('touchMove', [x, y - 15 * i]);
  await p.waitForTimeout(250); // o dedo para antes de sair: sem isso a página segue por inércia e o próximo toque só freia
  await dedo('touchEnd');
  assert.ok((await p.evaluate(() => scrollY)) > antes + 40, 'a página rola com o dedo sobre o mapa');
  assert.equal(await guardada(p), null);
  await centralizar();
  await dedo('touchStart', await centro('Guarapuava'));
  await p.locator('.etiqueta', { hasText: 'Guarapuava' }).waitFor();
  await p.waitForTimeout(450);
  const parada = await p.evaluate(() => scrollY);
  await dedo('touchMove', await centro('Pinhão')); // fica ao sul: o dedo desce, e a página não pode ir junto
  await p.locator('.etiqueta', { hasText: 'Pinhão' }).waitFor();
  assert.equal(await p.evaluate(() => scrollY), parada);
  assert.equal(await guardada(p), null, 'enquanto o dedo não sai, é só prévia');
  await dedo('touchEnd');
  await p.getByText('Pinhão está no mapa.').waitFor();
  assert.equal(await guardada(p), 'Pinhão');
  await p.fechar();
});

test('selecionar o texto da mensagem e soltar o mouse fora não fecha a folha; clicar fora fecha', async () => {
  const p = await t.abrir('/movimento/', { largura: 1366, altura: 768, cidade: CASCAVEL });
  await p.locator('[data-participar]').first().click();
  await p.fill('#conversa-texto', 'mudei o texto');
  const r = await p.locator('#conversa-texto').boundingBox();
  await p.mouse.move(r.x + 30, r.y + 20);
  await p.mouse.down();
  await p.mouse.move(20, 300, { steps: 4 });
  await p.mouse.up();
  assert.ok(await p.locator('#conversa').isVisible());
  assert.equal(await mensagem(p), 'mudei o texto');
  await p.mouse.click(20, 300);
  await p.locator('#conversa').waitFor({ state: 'hidden' });
  await p.locator('[data-participar]').first().click();
  assert.equal(await mensagem(p), 'mudei o texto', 'abrir de novo não apaga o que a pessoa escreveu');
  await p.fechar();
});

test('em O movimento a mensagem leva a cidade, e no celular o primeiro toque fora só baixa o teclado', async () => {
  const p = await t.abrir('/movimento/');
  const escrever = p.getByRole('button', { name: 'Escrever para o núcleo' });
  await p.locator('#cidade-movimento').fill('guarap');
  await p.getByRole('option', { name: 'Guarapuava' }).click();
  await escrever.click();
  assert.equal(await mensagem(p), 'Oi, MBL Paraná! Sou de Guarapuava. Quero participar do movimento. Como começo?');
  await p.fill('#conversa-texto', 'Sou de Guarapuava e posso ajudar no sábado.');
  await p.touchscreen.tap(180, 30);
  assert.ok(await p.locator('#conversa').isVisible());
  assert.notEqual(await p.evaluate(() => document.activeElement.id), 'conversa-texto', 'o teclado baixa');
  await p.touchscreen.tap(180, 30);
  await p.locator('#conversa').waitFor({ state: 'hidden' });
  await escrever.click();
  assert.equal(await mensagem(p), 'Sou de Guarapuava e posso ajudar no sábado.');
  await p.locator('#conversa [data-fecha]').click();
  await p.getByRole('link', { name: 'Quero participar' }).click();
  assert.ok(await p.locator('#conversa').isVisible(), 'quem já escolheu a cidade vai direto para a mensagem');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.getByRole('link', { name: 'Quero participar' }).click();
  await alcancavel(p, '#cidade-movimento');
  assert.ok(await p.locator('#conversa').isHidden(), 'quem não escolheu vai para o campo');
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('tocar numa pedra do mapa em tela baixa deixa os botões à vista', async () => {
  const p = await t.abrir('/', { largura: 360, altura: 640 });
  const { x, y } = await p.evaluate(() => { const r = document.querySelector('[data-c="4109401"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.touchscreen.tap(x, y);
  await p.getByText('Guarapuava está no mapa.').waitFor();
  await alcancavel(p, '.acoes [data-grupo]');
  await alcancavel(p, '[data-compartilhar]');
  await p.click('[data-compartilhar]');
  assert.ok(await p.locator('#historia').isVisible(), 'a folha abre na hora, antes de a imagem ficar pronta');
  const previa = p.locator('[data-previa]');
  await p.waitForFunction(() => document.querySelector('[data-previa]').naturalWidth === 1080);
  assert.equal(await previa.evaluate((i) => i.naturalHeight), 1920);
  assert.equal(await p.getAttribute('[data-baixar]', 'download'), 'mbl-parana-guarapuava.jpg');
  await p.click('#historia [data-fecha]');
  assert.ok(await p.evaluate(() => document.activeElement.hasAttribute('data-compartilhar')), 'o foco volta para o botão');
  await p.click('[data-apagar]');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Cidade apagada deste aparelho.');
  assert.equal(await p.locator('.etiqueta').isVisible(), false);
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('cada pino fica dentro da sua região e abre o formulário, que vira pedido para o núcleo', async () => {
  const p = await t.abrir('/');
  const pinos = await p.locator('.pino').evaluateAll((bs) => bs.map((b) => {
    const svg = document.querySelector('[data-mapa] svg'), li = b.parentElement, ponta = new DOMPoint(li.style.getPropertyValue('--x') * 1000, li.style.getPropertyValue('--y') * 701);
    const dentro = [...svg.querySelectorAll('[data-c]')].map((c) => [c, (() => { const { x, y, width, height } = c.getBBox(); return Math.hypot(x + width / 2 - ponta.x, y + height / 2 - ponta.y); })()]).sort((a, b) => a[1] - b[1])[0][0];
    return [b.dataset.grupo, dentro.getAttribute('class').match(/r(4\d)/)[1]];
  }));
  assert.equal(pinos.length, 6);
  for (const [grupo, onde] of pinos) assert.equal(onde, grupo, `o pino ${grupo} está na região ${onde}`);
  await p.getByRole('button', { name: 'Grupo do Oeste' }).click();
  await p.getByRole('heading', { name: 'Grupo do Oeste' }).waitFor();
  const pedir = p.getByRole('button', { name: 'Pedir para entrar' });
  await pedir.click();
  assert.ok(await p.locator('#conversa').isHidden(), 'sem preencher, não passa');
  await p.fill('#nome-grupo', 'Ana');
  await p.fill('#cidade-grupo', 'casc');
  await p.getByRole('option', { name: 'Cascavel' }).click();
  await pedir.click();
  assert.equal(await mensagem(p), 'Oi, MBL Paraná! Sou Ana, de Cascavel. Quero entrar no grupo de WhatsApp do Oeste.');
  assert.ok(await p.locator('#grupo').isHidden());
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

test('loja: escolher tamanho, somar no carrinho, ver o frete e mandar o pedido', async () => {
  const p = await t.abrir('/loja/');
  assert.equal(await p.locator('.mureta li').count(), produtos.length);
  const visiveis = () => p.locator('.mureta').first().locator('li:visible').count();
  assert.equal(await visiveis(), 6);
  await p.locator('[data-mais]:visible').first().click();
  assert.ok((await visiveis()) > 6);
  const quantas = () => p.locator('[data-quantas]').innerText(), por = p.getByRole('button', { name: 'Pôr no carrinho' });
  await p.locator('[data-peca="camiseta-mbl-crew"]').click();
  await por.click();
  await p.getByText('Escolha o tamanho.').waitFor();
  await p.getByText('GG', { exact: true }).click();
  await p.locator('#peca').getByRole('button', { name: 'Aumentar' }).click();
  await por.click();
  assert.equal(await quantas(), '2');
  await p.locator('[data-peca="pin-mbl-bflfz"]').click();
  assert.ok(await p.locator('[data-tamanhos]').isHidden(), 'peça sem tamanho não pergunta');
  await por.click();
  assert.equal(await quantas(), '3');
  await p.reload();
  assert.equal(await quantas(), '3', 'o carrinho fica no aparelho');
  await p.locator('[data-abrir-carrinho]').click();
  const pedir = p.getByRole('button', { name: 'Fazer pedido' });
  await pedir.click();
  await p.getByText('Digite o CEP para calcular o frete.').waitFor();
  await p.fill('#cep', '00000000');
  await p.getByText('Não achei esse CEP.').waitFor();
  await p.fill('#cep', '');
  await p.locator('#cep').pressSequentially('85801000');
  assert.equal(await p.inputValue('#cep'), '85801-000');
  await p.getByText('Entrega na região de Cascavel').waitFor();
  const total = () => p.locator('[data-total]').innerText(), comPac = await total();
  await p.locator('#carrinho .escolha', { hasText: 'SEDEX' }).click();
  assert.notEqual(await total(), comPac);
  await p.locator('#carrinho').getByRole('button', { name: 'Aumentar Pin MBL' }).click();
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Aumentar Pin MBL', 'o foco não se perde');
  await p.locator('#carrinho').getByRole('button', { name: 'Tirar Pin MBL' }).click();
  assert.equal(await p.locator('#carrinho li').count(), 1);
  await p.fill('#nome-pedido', 'Ana');
  await pedir.click();
  assert.match(await mensagem(p), /^Oi, MBL Paraná! Sou Ana\. Quero fazer este pedido:\n2 x Camiseta MBL Crew, tamanho GG: R\$\s259,80\nFrete estimado por SEDEX para o CEP 85801-000: /);
  assert.deepEqual(p.fora, [], 'nada sai do aparelho');
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('a prateleira do início começa alinhada ao título, com as fotos quadradas', async () => {
  for (const largura of [390, 1366]) {
    const p = await t.abrir('/', { largura });
    const r = await p.evaluate(() => { const c = (s) => document.querySelector(s).getBoundingClientRect(), f = c('.prateleira .peca'); return { peca: f.x, titulo: c('[data-prateleira]').x + parseFloat(getComputedStyle(document.querySelector('.miolo')).marginLeft), l: f.width, a: f.height }; });
    assert.ok(r.peca > 10 && Math.abs(r.peca - r.titulo) < 2, `${largura}: peça em ${r.peca}, título em ${r.titulo}`);
    assert.ok(Math.abs(r.l - r.a) < 1, `${largura}: foto de ${r.l}x${r.a}`);
    await p.fechar();
  }
});

test('o destaque do início abre a peça na loja, e a estampa vira mensagem', async () => {
  const p = await t.abrir('/');
  const link = p.locator('.prateleira a').first(), nome = await link.locator('.nome').innerText();
  await link.click();
  await p.waitForURL('**/loja/#peca-*');
  await p.getByRole('heading', { level: 2, name: nome }).waitFor();
  await p.locator('#peca [data-fecha]').click();
  await p.getByRole('radio', { name: 'Araucária' }).check();
  await p.getByRole('radio', { name: 'Terra roxa' }).check();
  await p.getByRole('button', { name: 'Eu usaria essa' }).click();
  assert.equal(await mensagem(p), 'Oi, MBL Paraná! Das ideias de estampa do site, eu usaria a da araucária, na camiseta terra roxa.');
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('a loja aberta mostra o que /admin/ publicou depois, sem deixar passar código', async () => {
  const p = await t.abrir('/loja/', { movimento: 'reduce' });
  const { atualizadoEm, secoes } = await ler('loja.json');
  const novo = { atualizadoEm: '2099-01-01T00:00:00.000Z', secoes, produtos: [{ slug: 'nova', nome: '<img src=x onerror=alert(1)>', preco: 10, secao: 'livros', tamanhos: [], pacote: 'camiseta' }] };
  assert.ok(atualizadoEm < novo.atualizadoEm);
  await p.route('**/loja/catalogo.json', (r) => r.fulfill({ json: novo }));
  await p.reload();
  await p.locator('.mureta li').getByText('<img src=x').waitFor();
  assert.equal(await p.locator('.mureta li').count(), 1);
  assert.ok(await p.locator('#vestir').isHidden(), 'seção vazia some');
  assert.equal(await p.locator('.mureta img').count(), 0);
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
  await p.locator('.abas').getByText('Mais').click();
  assert.equal(await p.locator('#mais').getByText('Porta-vozes').count(), 0, 'sem ninguém confirmado, o menu não promete nomes');
  await p.locator('#mais').getByText('Como entrar no movimento').click();
  await alcancavel(p, '#t-entrar');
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
  assert.equal(await p.locator('.mureta li:visible').count(), produtos.length, 'todas as peças à mostra');
  await p.fechar();
});
