import { after, before } from 'node:test';
import { chromium } from 'playwright-core';
import { servir } from './servidor.mjs';

/**
 * Sobe o site e o Chrome para um arquivo de teste.
 * Nada sai para a internet: pedido a outro endereço é barrado e anotado em p.fora. Erros de console, script e rede vão para p.erros.
 */
export function preparar(pasta) {
  const t = {};
  before(async () => {
    [t.site, t.chrome] = await Promise.all([(async () => servir({ pasta: await pasta?.() }))(), chromium.launch({ channel: 'chrome' })]);
  });
  after(async () => { await t.chrome?.close(); t.site?.fechar(); });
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
