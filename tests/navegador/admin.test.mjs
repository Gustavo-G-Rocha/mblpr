// /admin/ do começo ao fim, com um GitHub de mentira que guarda ramos, commits e arquivos na memória.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import sharp from 'sharp';
import { preparar } from './apoio.mjs';

const t = preparar();
const original = await readFile(new URL('../../src/data/loja.json', import.meta.url), 'utf8');

async function github(p, { chave = 'certa' } = {}) {
  const g = { ramos: { main: { 'src/data/loja.json': original }, 'gh-pages': {} }, commits: [], falhar: null };
  const objetos = {}, pontas = { main: 'c-main', 'gh-pages': 'c-gh-pages' };
  let n = 0;
  await p.route('https://api.github.com/**', (r) => {
    const q = r.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const ok = (json) => r.fulfill({ json, headers: cors }), nao = (status) => r.fulfill({ status, json: {}, headers: cors });
    if (q.headers().authorization !== `Bearer ${chave}`) return nao(401);
    const rota = new URL(q.url()).pathname.replace('/repos/Gustavo-G-Rocha/mblpr/', ''), d = q.method() === 'GET' ? null : q.postDataJSON();
    if (rota.startsWith('contents/')) return ok({ content: Buffer.from(g.ramos.main[rota.slice(9)]).toString('base64').replace(/(.{60})/g, '$1\n') });
    if (rota.startsWith('git/ref/heads/')) return ok({ object: { sha: pontas[rota.slice(14)] } });
    if (rota.startsWith('git/commits/')) return ok({ tree: { sha: `t-${rota.slice(12)}` } });
    const id = `o${++n}`;
    if (rota === 'git/blobs') { objetos[id] = Buffer.from(d.content, d.encoding === 'base64' ? 'base64' : 'utf8'); return ok({ sha: id }); }
    if (rota === 'git/trees') { objetos[id] = d; return ok({ sha: id }); }
    if (rota === 'git/commits') { objetos[id] = d; return ok({ sha: id }); }
    const ramo = rota.slice('git/refs/heads/'.length);
    if (g.falhar === ramo) return nao(500);
    assert.equal(d.force, false);
    const commit = objetos[d.sha], arvore = objetos[commit.tree];
    assert.deepEqual(commit.parents, [pontas[ramo]]);
    assert.equal(arvore.base_tree, `t-${pontas[ramo]}`, 'os outros arquivos do ramo ficam');
    for (const a of arvore.tree) g.ramos[ramo][a.path] = a.path.endsWith('.json') ? objetos[a.sha].toString() : objetos[a.sha];
    pontas[ramo] = d.sha;
    g.commits.push(ramo);
    return ok({});
  });
  return g;
}
const publicar = async (p, chave) => {
  await p.locator('[data-abre="#publicar"]').click();
  if (chave) await p.fill('#chave', chave);
  await p.getByRole('button', { name: 'Publicar agora' }).click();
};
const criar = async (p, nome) => {
  await p.locator('[data-novo]:enabled').click();
  await p.fill('#p-nome', nome);
  await p.fill('#p-preco', '139,90');
};

test('incluir com foto, conferir o rascunho na loja, mudar, excluir e publicar nos dois ramos', async () => {
  const p = await t.abrir('/admin/'), g = await github(p);
  await p.locator('[data-novo]:enabled').click();
  const guardar = p.getByRole('button', { name: 'Guardar no rascunho' });
  await guardar.click();
  await p.getByText('Dê um nome ao produto.').waitFor();
  await p.getByText('Digite um preço, como 129,90.').waitFor();
  await p.fill('#p-nome', 'Moletom Araucária');
  await p.fill('#p-preco', '239,90');
  await p.locator('#produto').getByText('P', { exact: true }).click(); // desmarca
  await p.locator('#produto').getByText('Moletom', { exact: true }).click();
  await p.setInputFiles('#p-foto', { name: 'foto.png', mimeType: 'image/png', buffer: await sharp({ create: { width: 900, height: 600, channels: 4, background: '#3a7' } }).png().toBuffer() });
  await p.locator('[data-foto]').waitFor();
  await guardar.click();
  await p.getByText('1 mudança no rascunho').waitFor();

  await p.getByRole('link', { name: 'Ver como fica' }).click();
  await p.getByText('Você está vendo o rascunho').waitFor();
  await p.locator('[data-peca="moletom-araucaria"]').click();
  assert.deepEqual(await p.locator('#peca .escolha').allInnerTexts(), ['M', 'G', 'GG']);
  await p.goto(`${t.site.url}/loja/`);
  assert.equal(await p.locator('[data-peca="moletom-araucaria"]').count(), 0, 'para os outros, a loja continua igual');

  await p.goto(`${t.site.url}/admin/`);
  await p.locator('[data-editar="pin-mbl-bflfz"]').click();
  await guardar.click();
  await p.getByText('1 mudança no rascunho').waitFor(); // guardar sem mexer não conta
  await p.locator('[data-editar="pin-mbl-bflfz"]').click();
  await p.locator('#produto').getByText('Esgotado').click();
  await guardar.click();
  await p.locator('[data-editar="dog-tag-mbl"]').click();
  await p.locator('[data-excluir]').click();
  await p.getByText('Toque de novo para excluir').click();
  await p.getByText('3 mudanças no rascunho').waitFor();

  await publicar(p, 'errada');
  await p.getByText('O GitHub não aceitou a chave.').waitFor();
  assert.deepEqual(g.commits, []);
  await p.fill('#chave', 'certa');
  await p.getByRole('button', { name: 'Publicar agora' }).click();
  await p.getByText('Publicado. A loja muda').waitFor();
  assert.deepEqual(g.commits, ['main', 'gh-pages']);
  const novo = JSON.parse(g.ramos.main['src/data/loja.json']), peca = novo.produtos[0];
  assert.equal(g.ramos['gh-pages']['loja/catalogo.json'], g.ramos.main['src/data/loja.json']);
  assert.match(peca.foto, /^loja\/fotos\/moletom-araucaria-\w+\.jpg$/);
  assert.deepEqual({ ...peca, foto: '' }, { slug: 'moletom-araucaria', nome: 'Moletom Araucária', preco: 239.9, secao: 'vestir', tamanhos: ['M', 'G', 'GG'], pacote: 'moletom', foto: '' });
  assert.equal((await sharp(g.ramos['gh-pages'][peca.foto]).metadata()).width, 640);
  assert.ok(g.ramos.main[`public/${peca.foto}`]);
  assert.equal(novo.produtos.find((x) => x.slug === 'pin-mbl-bflfz').esgotado, true);
  assert.ok(!novo.produtos.some((x) => x.slug === 'dog-tag-mbl'));
  assert.equal(await p.evaluate(() => Object.values(localStorage).join().includes('certa')), false, 'a chave não fica no aparelho');
  await p.fechar();
});

test('se cair no meio, publicar de novo termina o serviço; se outra pessoa publicou antes, nada é apagado', async () => {
  const p = await t.abrir('/admin/'), g = await github(p), guardar = p.getByRole('button', { name: 'Guardar no rascunho' });
  await criar(p, 'Caneca Pinhão');
  await guardar.click();
  g.falhar = 'gh-pages';
  await publicar(p, 'certa');
  await p.getByText('Não deu para publicar.').waitFor();
  g.falhar = null;
  await p.getByRole('button', { name: 'Publicar agora' }).click();
  await p.getByText('Publicado. A loja muda').waitFor();
  assert.ok(g.ramos['gh-pages']['loja/catalogo.json'].includes('Caneca Pinhão'));
  await p.reload(); // o site ainda mostra o antigo, mas o aparelho sabe o que publicou
  await p.locator('[data-editar="caneca-pinhao"]').waitFor();
  await criar(p, 'Outra');
  await guardar.click();
  const deOutro = JSON.stringify({ ...JSON.parse(original), atualizadoEm: '2099-01-01T00:00:00.000Z' });
  g.ramos.main['src/data/loja.json'] = deOutro;
  await publicar(p);
  await p.getByText('A loja mudou depois que você começou').waitFor();
  assert.equal(g.ramos.main['src/data/loja.json'], deOutro);
  await p.fechar();
});
