// O site como fica quando o núcleo preenche tudo (dados fictícios de config-cheia.ts), montado numa pasta temporária.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';
import jsqr from 'jsqr';
import sharp from 'sharp';
import { codigoPix } from '../../src/lib/pix.ts';
import { preparar } from './apoio.mjs';

const pasta = mkdtempSync(join(tmpdir(), 'mblpr-cheio-'));
after(() => rmSync(pasta, { recursive: true, force: true }));
const t = preparar(async () => {
  await promisify(execFile)(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', pasta], { env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', MBLPR_CONFIG: 'tests/navegador/config-cheia.ts' } });
  return pasta;
});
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
  await p.fill('#pix-valor', 'abc');
  await p.click('[data-pix] button');
  await p.getByText('Digite um valor, como 35,00.').waitFor();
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

test('com o Mail Club aberto, a página vende a assinatura e não a lista', async () => {
  const p = await t.abrir('/mail-club/');
  assert.equal(await p.getByRole('link', { name: 'Assinar o Mail Club' }).getAttribute('href'), 'https://assinatura.invalid/');
  assert.equal(await p.locator('#lista').count(), 0);
  assert.equal(await p.getByText('A definir').count(), 0);
  assert.deepEqual(p.erros, []);
  await p.goto(`${t.site.url}/privacidade/`);
  assert.ok(await p.getByText('Associação de Teste').first().isVisible());
  await p.fechar();
});
