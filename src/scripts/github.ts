// Grava arquivos no repositório do site, com a chave de quem está em /admin/. Cada gravação é um commit só, e nunca passa por cima do de outra pessoa.
const API = 'https://api.github.com/repos/';
export interface Arquivo { caminho: string; conteudo: string; base64?: boolean }
export class ErroGitHub extends Error { constructor(public codigo: number) { super(`GitHub ${codigo}`); } }

export function abrirRepositorio(repositorio: string, chave: string) {
  async function pedir(caminho: string, corpo?: unknown, metodo = corpo ? 'POST' : 'GET') {
    const r = await fetch(`${API}${repositorio}/${caminho}`, {
      method: metodo, body: corpo ? JSON.stringify(corpo) : undefined, cache: 'no-store', signal: AbortSignal.timeout(30000),
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${chave}`, 'x-github-api-version': '2022-11-28' },
    });
    if (!r.ok) throw new ErroGitHub(r.status);
    return r.json();
  }
  return {
    async ler(ramo: string, caminho: string): Promise<string> {
      const { content } = await pedir(`contents/${caminho}?ref=${ramo}`);
      return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
    },
    async gravar(ramo: string, arquivos: Arquivo[], mensagem: string) {
      const pai = (await pedir(`git/ref/heads/${ramo}`)).object.sha;
      const base = (await pedir(`git/commits/${pai}`)).tree.sha, tree = [];
      for (const a of arquivos) tree.push({ path: a.caminho, mode: '100644', type: 'blob', sha: (await pedir('git/blobs', { content: a.conteudo, encoding: a.base64 ? 'base64' : 'utf-8' })).sha });
      const arvore = (await pedir('git/trees', { base_tree: base, tree })).sha;
      const { sha } = await pedir('git/commits', { message: mensagem, tree: arvore, parents: [pai] });
      await pedir(`git/refs/heads/${ramo}`, { sha, force: false }, 'PATCH');
    },
  };
}
