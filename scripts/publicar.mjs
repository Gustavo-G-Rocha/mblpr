// Publica a pasta dist no branch gh-pages, sem mexer nos seus arquivos nem no branch atual.
// Uso: npm run publicar (testa e monta o site antes).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const BRANCH = 'gh-pages';
const git = (args, env = {}) => execFileSync('git', args, { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).trim();
const tentar = (args) => { try { return git(args); } catch { return ''; } };

for (const arquivo of ['dist/index.html', 'dist/404.html', 'dist/.nojekyll']) {
  if (!existsSync(arquivo)) { console.error(`Falta ${arquivo}. Rode npm run build antes.`); process.exit(1); }
}
// com domínio próprio o GitHub serve o site na raiz, e um site montado para /mblpr abriria lá sem links nem imagens
const dominio = existsSync('dist/CNAME') && readFileSync('dist/CNAME', 'utf8').trim().toLowerCase();
if (dominio && !readFileSync('dist/index.html', 'utf8').includes(`"https://${dominio}/`)) {
  console.error(`O site foi montado para outro endereço. Rode de novo com SITE_URL=https://${dominio} (no PowerShell: $env:SITE_URL='https://${dominio}'; npm run publicar).`);
  process.exit(1);
}

// /admin/ grava produtos direto no GitHub: publicar com o catálogo antigo apagaria o que foi feito lá
tentar(['fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
const versao = (texto) => { try { return JSON.parse(texto).atualizadoEm ?? ''; } catch { return ''; } };
if (versao(tentar(['show', 'refs/remotes/origin/main:src/data/loja.json'])) > versao(readFileSync('dist/loja/catalogo.json', 'utf8'))) {
  console.error('A loja foi atualizada por /admin/ e esta cópia está atrás. Rode git pull e publique de novo.');
  process.exit(1);
}

const pasta = mkdtempSync(join(tmpdir(), 'mblpr-'));
try {
  // índice temporário: o git monta a árvore do site sem tocar no índice do projeto
  const env = { GIT_INDEX_FILE: join(pasta, 'indice') };
  git(['--work-tree', resolve('dist'), 'add', '--all', '--force', '.'], env);
  const arvore = git(['write-tree'], env);
  tentar(['fetch', '--quiet', 'origin', `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
  const pai = tentar(['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${BRANCH}`]);
  if (pai && git(['rev-parse', `${pai}^{tree}`]) === arvore) {
    console.log('O site publicado já está igual a esta versão.');
  } else {
    const origem = tentar(['rev-parse', '--short', 'HEAD']);
    const commit = git(['commit-tree', arvore, ...(pai ? ['-p', pai] : []), '-m', `Publica o site${origem ? ` (${origem})` : ''}`]);
    git(['push', 'origin', `${commit}:refs/heads/${BRANCH}`]); // sem --force: se alguém publicou no meio, para aqui
    console.log(`Publicado em ${BRANCH}: ${commit.slice(0, 7)}`);
  }
} catch (e) {
  console.error(`Não publicou. O git respondeu:\n${(e.stderr || e.message).trim()}`);
  process.exitCode = 1;
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
