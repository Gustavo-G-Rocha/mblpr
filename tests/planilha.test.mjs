// Roda integracoes/google-apps-script.gs com uma planilha de mentira.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

function montar() {
  const abas = {};
  const nova = (linhas = []) => ({
    linhas, appendRow: (l) => linhas.push(l), setFrozenRows() {}, getLastRow: () => linhas.length, deleteRow: (n) => linhas.splice(n - 1, 1),
    getRange: (l, c, n) => ({ getValues: () => linhas.slice(l - 1, l - 1 + n).map((x) => [x[c - 1]]) }),
  });
  const ctx = vm.createContext({
    Date, console: { error() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => abas[n] ?? null, insertSheet: (n) => (abas[n] = nova()) }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
  });
  vm.runInContext(readFileSync(new URL('../integracoes/google-apps-script.gs', import.meta.url), 'utf8'), ctx);
  return { abas, ctx, enviar: (d) => ctx.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } }) };
}
const certo = { tipo: 'apoio', nome: 'Ana', cidade: 'Londrina', formas: 'dar carona', detalhe: '', contato: 'ana@teste.invalid', aceite: 'sim' };

test('grava um cadastro autorizado na aba certa, com cabeçalho', () => {
  const p = montar();
  assert.deepEqual(p.enviar(certo), { ok: true });
  assert.deepEqual(Array.from(p.abas.apoio.linhas[0]), ['quando', 'nome', 'cidade', 'formas', 'detalhe', 'contato', 'aceite']);
  assert.deepEqual(Array.from(p.abas.apoio.linhas[1]).slice(1), ['Ana', 'Londrina', 'dar carona', '', 'ana@teste.invalid', 'sim']);
});

test('recusa sem autorização, sem contato, de tipo desconhecido, grande demais ou quebrado', () => {
  const p = montar();
  for (const d of [{ ...certo, aceite: '' }, { ...certo, contato: '  ' }, { ...certo, tipo: 'constructor' }, { ...certo, tipo: '__proto__' }, { ...certo, detalhe: 'x'.repeat(5000) }, 'isto não é json', 'null']) assert.deepEqual(p.enviar(d), { ok: false }, JSON.stringify(d).slice(0, 80));
  assert.deepEqual(p.ctx.doPost(undefined), { ok: false });
  assert.deepEqual(p.abas, {});
});

test('texto malicioso não vira fórmula na planilha', () => {
  const p = montar();
  p.enviar({ ...certo, nome: '=IMPORTXML("https://x")', detalhe: '+1', cidade: '@a', contato: '-2' });
  for (const c of Array.from(p.abas.apoio.linhas[1]).slice(1, 6)) assert.doesNotMatch(c, /^[=+\-@]/);
});

test('a limpeza apaga só o que passou de 12 meses', () => {
  const p = montar(), dia = 864e5;
  p.enviar(certo); p.enviar(certo); p.enviar(certo);
  p.abas.apoio.linhas[1][0] = new Date(Date.now() - 400 * dia);
  p.abas.apoio.linhas[2][0] = new Date(Date.now() - 300 * dia);
  p.ctx.apagarAntigos();
  assert.equal(p.abas.apoio.linhas.length, 3);
  assert.equal(p.abas.apoio.linhas[0][0], 'quando');
});
