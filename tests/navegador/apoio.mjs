import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { after, before } from 'node:test';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import { servir } from './servidor.mjs';

const ASTRO = join(dirname(createRequire(import.meta.url).resolve('astro/package.json')), 'bin/astro.mjs');
/** Monta o site com outro arquivo no lugar de src/config/site.ts. */
const montar = (config, pasta) =>
  promisify(execFile)(process.execPath, [ASTRO, 'build', '--outDir', pasta], { env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', MBLPR_CONFIG: config } });

/**
 * Sobe o site e o Chrome para um arquivo de teste. Sem configuração, usa a pasta dist.
 * Nada sai para a internet: pedido a outro endereço é barrado e anotado em p.fora. Erros de console, script e rede vão para p.erros.
 */
export function preparar(config) {
  const t = {};
  let pasta;
  before(async () => { // um depois do outro: se um falhar, o outro é fechado no fim
    if (config) {
      mkdirSync('.astro', { recursive: true });
      pasta = mkdtempSync('.astro/teste-'); // dentro do projeto: fora dele, duas montagens ao mesmo tempo usam a mesma pasta de trabalho e se atropelam
      await montar(config, pasta);
    }
    t.site = await servir({ pasta });
    t.chrome = await chromium.launch({ channel: 'chrome' });
  });
  after(async () => {
    await t.chrome?.close();
    t.site?.fechar();
    if (pasta) rmSync(pasta, { recursive: true, force: true });
  });
  t.abrir = async (rota, { largura = 390, altura = 844, movimento = 'reduce', cidade, ...opcoes } = {}) => {
    const toque = largura < 1000;
    const ctx = await t.chrome.newContext({ viewport: { width: largura, height: altura }, isMobile: toque, hasTouch: toque, locale: 'pt-BR', reducedMotion: movimento, permissions: ['clipboard-read', 'clipboard-write'], ...opcoes });
    ctx.setDefaultTimeout(8000);
    ctx.setDefaultNavigationTimeout(25000); // máquina ocupada demora a abrir; isso não é defeito do site
    const fora = [], erros = [];
    await ctx.route((url) => !url.href.startsWith(t.site.url) && url.protocol.startsWith('http'), (rota) => { fora.push(rota.request().url()); return rota.abort(); });
    if (cidade) await ctx.addInitScript((c) => localStorage.setItem('mblpr:cidade', JSON.stringify(c)), cidade);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && erros.push(m.text())); // falha de rede já entra na linha de baixo, com o endereço
    p.on('response', (r) => r.status() >= 400 && r.url() !== t.site.url + rota && erros.push(`${r.status()} ${r.url()}`));
    const resposta = await p.goto(t.site.url + rota);
    await p.evaluate('document.fonts.ready.then(() => 0)').catch(() => {}); // com JavaScript desligado não há o que esperar
    return Object.assign(p, { fora, erros, codigo: resposta.status(), fechar: () => ctx.close() });
  };
  return t;
}

/** Roda os casos com poucas abas ao mesmo tempo, para não afogar a máquina. */
export async function emLotes(itens, fn, juntos = 4) {
  const fila = [...itens.entries()], saida = [];
  await Promise.all(Array.from({ length: juntos }, async () => { for (let v; (v = fila.shift());) saida[v[0]] = await fn(v[1]); }));
  return saida;
}
