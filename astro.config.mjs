import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { resolve } from 'node:path';

// Endereço de publicação, com a pasta se houver. Para usar domínio próprio, rode com SITE_URL=https://seudominio.org.br
const endereco = new URL(process.env.SITE_URL ?? 'https://gustavo-g-rocha.github.io/mblpr');
// Só para os testes: troca src/config/site.ts por outro arquivo, para conferir o site com Pix, WhatsApp e planilha preenchidos.
const outra = process.env.MBLPR_CONFIG;

export default defineConfig({
  site: endereco.origin,
  base: endereco.pathname,
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (pagina) => !pagina.includes('/404') })],
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // Sem este alvo, o minificador põe animation-timeline dentro de animation. Nenhum navegador aceita, e as animações de rolagem somem do site publicado.
  vite: {
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
    resolve: { alias: outra ? [{ find: '../config/site', replacement: resolve(outra) }] : [] },
  },
});
