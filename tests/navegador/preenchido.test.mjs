// O site como fica quando o núcleo preenche tudo, com os dados fictícios de config-cheia.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import jsqr from 'jsqr';
import sharp from 'sharp';
import { codigoPix } from '../../src/lib/pix.ts';
import { preparar } from './apoio.mjs';

const t = preparar('tests/navegador/config-cheia.ts');
const PIX = { chave: '123e4567-e12b-12d1-a456-426655440000', titular: 'Associação de Teste do Paraná', cidade: 'Curitiba', txid: 'MBLPARANA' };

test('Pix: o código copiado e o QR Code levam a chave e o valor certos', async () => {
  const p = await t.abrir('/apoie/', { deviceScaleFactor: 2 });
  const copiar = async () => { await p.click('[data-pix] button'); return p.evaluate(() => navigator.clipboard.readText()); };
  const cor = (texto) => p.locator('[data-pix] .escolha', { hasText: texto }).evaluate((e) => getComputedStyle(e, '::before').backgroundColor);
  assert.equal(await copiar(), codigoPix(PIX), 'sem valor marcado, a pessoa digita no banco');
  const solta = await cor('R$ 50');
  await p.getByText('R$ 50', { exact: true }).click();
  await p.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
  assert.notEqual(await cor('R$ 50'), solta, 'a pedra marcada muda de cor');
  assert.equal(await copiar(), codigoPix({ ...PIX, valor: 50 }));
  await p.getByText('Outro valor').click();
  assert.equal(await p.evaluate(() => document.activeElement.id), 'pix-valor', 'tocar em Outro valor já leva ao campo');
  await p.fill('#pix-valor', 'abc');
  await p.click('[data-pix] button');
  await p.getByText('Digite um valor, como 35,00.').waitFor();
  assert.equal(await p.getAttribute('#pix-valor', 'aria-invalid'), 'true');
  await p.fill('#pix-valor', '1.234,56');
  assert.equal(await copiar(), codigoPix({ ...PIX, valor: 1234.56 }));
  await p.click('[data-qr] summary');
  await p.locator('.qr svg').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const { data, info } = await sharp(await p.locator('.qr svg').screenshot()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal((jsqr.default ?? jsqr)(new Uint8ClampedArray(data), info.width, info.height)?.data, codigoPix({ ...PIX, valor: 1234.56 }));
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('formulário: só envia com autorização, grava na planilha e tem saída se falhar', async () => {
  const p = await t.abrir('/apoie/');
  const recebidos = [];
  let ok = true;
  await p.route('https://planilha.invalid/exec', (r) => { recebidos.push(r.request().postDataJSON()); return r.fulfill({ json: { ok }, headers: { 'access-control-allow-origin': '*' } }); });
  const preencher = async () => { await p.getByText('Dar carona').click(); await p.fill('#nome', 'Ana'); await p.fill('#apoie-contato', 'ana@teste.invalid'); };
  const enviar = () => p.getByRole('button', { name: 'Avisar o núcleo' }).click();
  await preencher();
  await enviar();
  assert.equal(recebidos.length, 0, 'sem a autorização, nada sai');
  await p.check('[name=aceite]');
  await enviar();
  await p.getByText('Recebido.').waitFor();
  assert.deepEqual(recebidos[0], { tipo: 'apoio', formas: 'dar carona', nome: 'Ana', cidade: '', detalhe: '', contato: 'ana@teste.invalid', aceite: 'sim' });
  assert.equal(await p.inputValue('#nome'), '', 'o formulário volta vazio');
  ok = false;
  await preencher();
  await p.check('[name=aceite]');
  await enviar();
  await p.locator('#conversa[open]').waitFor();
  assert.match(await p.getAttribute('[data-acao]', 'href'), /^https:\/\/wa\.me\/5541900000000\?text=Oi%2C%20MBL%20Paran%C3%A1/);
  await p.fechar();
});

test('grupo: o link do WhatsApp só aparece depois do formulário, e só se for convite de verdade', async () => {
  const p = await t.abrir('/');
  assert.ok(!(await p.content()).includes('chat.whatsapp.com'), 'o link não está no código da página');
  const recebidos = [];
  let link = 'https://chat.whatsapp.com/teste';
  await p.route('https://planilha.invalid/exec', (r) => { recebidos.push(r.request().postDataJSON()); return r.fulfill({ json: { ok: true, link }, headers: { 'access-control-allow-origin': '*' } }); });
  const pedir = async (regiao) => {
    await p.locator(`.pino[data-grupo="${regiao}"]`).click();
    await p.fill('#nome-grupo', 'Ana');
    await p.fill('#cidade-grupo', 'Cascavel');
    await p.getByRole('option', { name: 'Cascavel' }).click();
    await p.fill('#grupo-contato', 'ana@teste.invalid');
  };
  const enviar = () => p.getByRole('button', { name: 'Receber o link' }).click();
  const abrir = p.getByRole('link', { name: 'Abrir o grupo no WhatsApp' });
  await pedir(45);
  await enviar();
  assert.equal(recebidos.length, 0, 'sem a autorização, nada sai');
  await p.locator('#grupo [name=aceite]').check();
  await enviar();
  await abrir.waitFor();
  assert.equal(await abrir.getAttribute('href'), link);
  assert.deepEqual(recebidos[0], { tipo: 'grupo', nome: 'Ana', cidade: 'Cascavel', contato: 'ana@teste.invalid', aceite: 'sim', regiao: 'Oeste' });
  await p.locator('#grupo [data-fecha]').click();
  link = 'javascript:alert(1)';
  await pedir(43);
  assert.ok(await abrir.isHidden(), 'outro grupo pede o formulário de novo');
  await p.locator('#grupo [name=aceite]').check();
  await enviar();
  await p.locator('#grupo').getByText('Recebido.').waitFor();
  assert.ok(await abrir.isHidden());
  assert.deepEqual(p.erros, []);
  await p.fechar();
});

test('com o Mail Club aberto, a página vende a assinatura e não a lista', async () => {
  const p = await t.abrir('/mail-club/');
  assert.equal(await p.getByRole('link', { name: 'Assinar o Mail Club' }).getAttribute('href'), 'https://assinatura.invalid/');
  assert.equal(await p.locator('#lista').count(), 0);
  assert.equal(await p.getByText('A definir').count(), 0);
  assert.deepEqual(p.erros, []);
  await p.goto(`${t.site.url}/privacidade/`);
  assert.ok(await p.getByText('Associação de Teste').first().isVisible());
  await p.locator('.abas').getByText('Mais').click();
  await p.locator('#mais').getByText('História e porta-vozes do MBL').click();
  await p.getByRole('heading', { name: 'Pessoa de Teste' }).waitFor();
  await p.fechar();
});
