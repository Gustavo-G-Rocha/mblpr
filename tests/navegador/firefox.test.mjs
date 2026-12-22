// O mesmo site em outro motor. Usa o Firefox instalado na máquina; sem ele, o teste é pulado.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firefox } from 'playwright-core';
import { emLotes, preparar } from './apoio.mjs';

const t = preparar();

test('no Firefox as páginas saem do mesmo tamanho que no Chrome e sem erro', async (caso) => {
  const raposa = await firefox.launch({ channel: 'moz-firefox' }).catch(() => null);
  if (!raposa) return caso.skip('Firefox não está instalado');
  try {
    const ctx = await raposa.newContext({ viewport: { width: 390, height: 844 } });
    ctx.setDefaultNavigationTimeout(25000);
    const medir = (p) => p.evaluate(async () => {
      for (const i of document.querySelectorAll('img[loading="lazy"]')) i.loading = 'eager';
      await Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]);
      return { altura: document.documentElement.scrollHeight, sobra: document.documentElement.scrollWidth - innerWidth };
    });
    await emLotes(['/', '/loja/', '/mail-club/', '/apoie/', '/movimento/', '/privacidade/'], async (rota) => {
      const c = await t.abrir(rota, { isMobile: false, hasTouch: false });
      const f = await ctx.newPage(), erros = [];
      f.on('pageerror', (e) => erros.push(e.message));
      await f.goto(t.site.url + rota);
      const [chrome, outro] = await Promise.all([medir(c), medir(f)]);
      assert.equal(outro.sobra, 0, `${rota} rola para o lado`);
      assert.ok(Math.abs(outro.altura - chrome.altura) < chrome.altura * 0.02, `${rota}: ${outro.altura}px no Firefox, ${chrome.altura}px no Chrome`);
      assert.deepEqual(erros, [], rota);
      await Promise.all([c.fechar(), f.close()]);
    }, 3);
  } finally {
    await raposa.close();
  }
});
