// Serve a pasta dist como o GitHub Pages: pasta com index.html, redireciona para a barra final e usa 404.html.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };

export function servir({ pasta = process.env.MBLPR_DIST ?? 'dist', base = '/mblpr', porta = 0 } = {}) {
  const servidor = createServer(async (req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const responder = async (arquivo, codigo = 200) => {
      let corpo = await readFile(arquivo);
      const tipo = TIPOS[extname(arquivo)] ?? 'application/octet-stream', cabecalho = { 'content-type': tipo, 'cache-control': 'max-age=600' };
      if (/text|json|svg|xml/.test(tipo) && /gzip/.test(req.headers['accept-encoding'] ?? '')) { corpo = gzipSync(corpo); cabecalho['content-encoding'] = 'gzip'; }
      res.writeHead(codigo, cabecalho).end(corpo);
    };
    try {
      if (!`${caminho}/`.startsWith(`${base}/`)) throw 0;
      const alvo = join(pasta, normalize(caminho.slice(base.length) || '/'));
      if ((await stat(alvo)).isDirectory()) {
        if (!caminho.endsWith('/')) return res.writeHead(301, { location: `${caminho}/` }).end();
        return await responder(join(alvo, 'index.html'));
      }
      await responder(alvo);
    } catch {
      await responder(join(pasta, '404.html'), 404).catch(() => res.writeHead(404).end());
    }
  });
  return new Promise((ok) => servidor.listen(porta, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${servidor.address().port}${base}`, fechar: () => servidor.close() })));
}

// node tests/navegador/servidor.mjs [porta] [pasta]
const [, eu, porta = 4500, pasta] = process.argv;
if (eu && import.meta.url === pathToFileURL(eu).href) console.log((await servir({ porta: Number(porta), pasta })).url);
