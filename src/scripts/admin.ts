// /admin/: edita o catálogo em rascunho e publica com a chave do GitHub de quem está usando.
import { site } from '../config/site';
import { catalogo as daPagina } from '../data/loja';
import { criarSlug, lerPreco, reais, sanear, type Catalogo, type Cor, type Pacote, type Produto } from '../lib/catalogo';
import { normalizar } from '../lib/busca';
import { daSecao, enderecoDaFoto, esc, figura } from '../lib/vitrine';
import { baixarCatalogo, guardarRascunho, lerRascunho } from './catalogo';
import { abrirRepositorio, ErroGitHub, type Arquivo } from './github';
import './folhas';

const um = <T extends Element = HTMLElement>(seletor: string, dentro: ParentNode = document) => dentro.querySelector<T>(seletor)!;
const lista = um('[data-lista]'), situacao = um('[data-situacao]'), procurar = um<HTMLInputElement>('#procurar'), novo = um<HTMLButtonElement>('[data-novo]');
const folha = um<HTMLDialogElement>('#produto'), form = um<HTMLFormElement>('form', folha);
const campo = <T = HTMLInputElement>(nome: string) => form.elements.namedItem(nome) as T;
let publicado: Catalogo = daPagina, atual: Catalogo = daPagina, base = daPagina.atualizadoEm;
let editando: string | null = null, foto: string | undefined;

const igual = (a?: Produto, b?: Produto) => JSON.stringify(a) === JSON.stringify(b);
const mudancas = () => {
  const antes = new Map(publicado.produtos.map((p) => [p.slug, p])), agora = new Set(atual.produtos.map((p) => p.slug));
  return atual.produtos.filter((p) => !igual(p, antes.get(p.slug))).length + publicado.produtos.filter((p) => !agora.has(p.slug)).length;
};

function mostrar(aviso?: string) {
  const n = mudancas(), termo = normalizar(procurar.value), antes = new Map(publicado.produtos.map((p) => [p.slug, p]));
  situacao.textContent = aviso ?? (n ? `${n} ${n === 1 ? 'mudança' : 'mudanças'} no rascunho` : `${atual.produtos.length} produtos, tudo publicado`);
  um('[data-com-rascunho]').hidden = !n;
  lista.innerHTML = atual.secoes.map((s) => {
    const todos = daSecao(atual, s.id), itens = todos.filter((p) => normalizar(`${p.nome} ${p.detalhe ?? ''}`).includes(termo));
    return itens.length ? `<h2>${esc(s.nome)}</h2><ul>${itens.map((p) => {
      const marca = !antes.has(p.slug) ? 'Novo' : igual(p, antes.get(p.slug)) ? '' : 'Mudou';
      return `<li><button type="button" class="linha" data-editar="${p.slug}">${figura(p, todos.indexOf(p), 'figura')}<span><b>${esc(p.nome)}</b><small>${p.tamanhos.join(', ') || 'Tamanho único'}${p.esgotado ? ', esgotado' : ''}</small> ${marca && `<mark>${marca}</mark>`}</span><span class="valor">${reais(p.preco)}</span></button></li>`;
    }).join('')}</ul>` : '';
  }).join('') || '<p>Nenhum produto com esse nome.</p>';
}

/** Troca a lista de produtos e guarda o rascunho. Devolve false se o aparelho não deixou guardar. */
function mudar(produtos: Produto[]) {
  const antes = atual;
  atual = { ...atual, produtos };
  if (!guardarRascunho(mudancas() ? { base, catalogo: atual } : null)) { atual = antes; return false; }
  mostrar();
  return true;
}

/* ---------- editar ---------- */

const errar = (id: string, texto = '') => {
  um(`#e-${id}`).textContent = texto;
  um(`#p-${id}`).toggleAttribute('aria-invalid', Boolean(texto));
  if (texto) um(`#p-${id}`).setAttribute('aria-invalid', 'true');
};
function mostrarFoto(nova?: string) {
  foto = nova;
  const img = um<HTMLImageElement>('[data-foto]');
  img.hidden = um('[data-sem-foto]').hidden = !nova;
  if (nova) img.src = enderecoDaFoto(nova);
  else img.removeAttribute('src');
}
function editar(p?: Produto) {
  editando = p?.slug ?? null;
  form.reset();
  for (const id of ['nome', 'preco', 'foto']) errar(id);
  um('h2', folha).textContent = p ? 'Mudar produto' : 'Novo produto';
  campo('nome').value = p?.nome ?? '';
  campo('detalhe').value = p?.detalhe ?? '';
  campo('preco').value = p ? p.preco.toFixed(2).replace('.', ',') : '';
  campo('secao').value = p?.secao ?? atual.secoes[0].id;
  const tamanhos = p?.tamanhos ?? ['P', 'M', 'G', 'GG'];
  for (const c of form.querySelectorAll<HTMLInputElement>('[name="tamanhos"]')) c.checked = tamanhos.includes(c.value);
  campo<RadioNodeList>('pacote').value = p?.pacote ?? 'camiseta';
  if (p?.cor) campo<RadioNodeList>('cor').value = p.cor;
  campo('destaque').checked = Boolean(p?.destaque);
  campo('esgotado').checked = Boolean(p?.esgotado);
  const excluir = um('[data-excluir]');
  excluir.hidden = !p;
  excluir.textContent = 'Excluir produto';
  delete excluir.dataset.certeza;
  mostrarFoto(p?.foto);
  folha.showModal();
}
novo.addEventListener('click', () => editar());
lista.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-editar]');
  if (b) editar(atual.produtos.find((p) => p.slug === b.dataset.editar));
});
procurar.addEventListener('input', () => mostrar());

/** Recorta no centro e reduz para 640 x 640. A foto vai junto do rascunho, então precisa ser leve. */
async function reduzir(arquivo: File) {
  const imagem = await createImageBitmap(arquivo), lado = Math.min(imagem.width, imagem.height);
  const tela = Object.assign(document.createElement('canvas'), { width: 640, height: 640 }), ctx = tela.getContext('2d')!;
  ctx.fillStyle = '#fff'; // JPEG não tem transparência
  ctx.fillRect(0, 0, 640, 640);
  ctx.drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, 640, 640);
  imagem.close();
  return tela.toDataURL('image/jpeg', 0.82);
}
um<HTMLInputElement>('#p-foto').addEventListener('change', async (e) => {
  const alvo = e.target as HTMLInputElement, arquivo = alvo.files?.[0];
  if (!arquivo) return;
  try { mostrarFoto(await reduzir(arquivo)); errar('foto'); } catch { errar('foto', 'Não consegui abrir essa imagem. Tente em JPG ou PNG.'); }
  alvo.value = '';
});
um('[data-sem-foto]').addEventListener('click', () => { mostrarFoto(); um('#p-foto').focus(); });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form), texto = (n: string) => String(d.get(n) ?? '').replace(/\s+/g, ' ').trim();
  const nome = texto('nome'), preco = lerPreco(texto('preco'));
  errar('nome', nome ? '' : 'Dê um nome ao produto.');
  errar('preco', preco > 0 ? '' : 'Digite um preço, como 129,90.');
  const ruim = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (ruim) return ruim.focus();
  const antigo = atual.produtos.find((p) => p.slug === editando);
  // a ordem dos campos é a do arquivo: assim, guardar sem mudar nada não conta como mudança
  const p: Produto = {
    slug: antigo?.slug ?? criarSlug(nome, [...atual.produtos, ...publicado.produtos].map((x) => x.slug)), nome,
    ...(texto('detalhe') && { detalhe: texto('detalhe') }), preco, secao: texto('secao'), tamanhos: d.getAll('tamanhos') as string[], pacote: texto('pacote') as Pacote,
    ...(d.has('destaque') && { destaque: true }), ...(d.has('esgotado') && { esgotado: true }), ...(texto('cor') && { cor: texto('cor') as Cor }), ...(foto && { foto }),
  };
  if (!mudar(antigo ? atual.produtos.map((x) => (x === antigo ? p : x)) : [p, ...atual.produtos])) return errar('foto', 'Este aparelho está sem espaço para o rascunho. Publique o que já tem ou tire a foto.');
  folha.close();
});
um('[data-excluir]').addEventListener('click', (e) => {
  const b = e.currentTarget as HTMLElement;
  if (!b.dataset.certeza) { b.dataset.certeza = 'sim'; b.textContent = 'Toque de novo para excluir'; return; }
  mudar(atual.produtos.filter((p) => p.slug !== editando));
  folha.close();
});
um('[data-descartar]').addEventListener('click', (e) => {
  const b = e.currentTarget as HTMLElement;
  if (!b.dataset.certeza) {
    b.dataset.certeza = 'sim';
    b.textContent = 'Descartar tudo?';
    setTimeout(() => { delete b.dataset.certeza; b.textContent = 'Descartar'; }, 4000);
    return;
  }
  guardarRascunho(null);
  atual = publicado;
  base = publicado.atualizadoEm;
  mostrar('Rascunho descartado');
});

/* ---------- publicar ---------- */

const saida = um<HTMLDialogElement>('#publicar'), chave = um<HTMLInputElement>('#chave'), erroChave = um('#e-chave');
const CHAVE = 'mblpr:chave', ULTIMO = 'mblpr:publicado';
try { chave.value = sessionStorage.getItem(CHAVE) ?? ''; } catch { /* sem memória, a pessoa cola de novo */ }

/** Tira as fotos novas de dentro do catálogo e as transforma em arquivos. */
function separar(c: Catalogo) {
  const fotos: Arquivo[] = [], marca = Date.now().toString(36);
  const produtos = c.produtos.map((p) => {
    if (!p.foto?.startsWith('data:')) return p;
    const caminho = `loja/fotos/${p.slug}-${marca}.jpg`;
    fotos.push({ caminho, conteudo: p.foto.slice(p.foto.indexOf(',') + 1), base64: true });
    return { ...p, foto: caminho };
  });
  return { fotos, catalogo: { ...c, atualizadoEm: new Date().toISOString(), produtos } };
}
class Conflito extends Error {}

async function publicar() {
  const repo = abrirRepositorio(site.repositorio, chave.value.trim());
  const noAr = sanear(JSON.parse(await repo.ler('main', 'src/data/loja.json')));
  if (noAr?.atualizadoEm !== base) throw new Conflito();
  const { fotos, catalogo } = separar(atual), texto = `${JSON.stringify(catalogo, null, 1)}\n`;
  await repo.gravar('main', [{ caminho: 'src/data/loja.json', conteudo: texto }, ...fotos.map((f) => ({ ...f, caminho: `public/${f.caminho}` }))], 'Atualiza os produtos da loja');
  // daqui em diante o código-fonte já mudou: se o passo seguinte falhar, publicar de novo parte desta versão
  base = catalogo.atualizadoEm;
  guardarRascunho({ base, catalogo: atual });
  // o site no ar recebe o mesmo catálogo, sem precisar montar tudo de novo
  await repo.gravar('gh-pages', [{ caminho: 'loja/catalogo.json', conteudo: texto }, ...fotos], 'Atualiza os produtos da loja');
  publicado = atual = catalogo;
  guardarRascunho(null);
  try { localStorage.setItem(ULTIMO, JSON.stringify(catalogo)); } catch { /* só adia a próxima edição em um minuto */ }
}
um('form', saida).addEventListener('submit', async (e) => {
  e.preventDefault();
  const botao = um<HTMLButtonElement>('button:not([type])', saida);
  if (botao.hasAttribute('aria-disabled')) return;
  erroChave.textContent = '';
  if (!chave.value.trim()) { erroChave.textContent = 'Cole a chave do GitHub.'; return chave.focus(); }
  botao.setAttribute('aria-disabled', 'true');
  botao.textContent = 'Publicando';
  try {
    await publicar();
    try { sessionStorage.setItem(CHAVE, chave.value.trim()); } catch { /* idem */ }
    saida.close();
    mostrar('Publicado. A loja muda em cerca de um minuto.');
  } catch (erro) {
    const codigo = erro instanceof ErroGitHub ? erro.codigo : 0;
    erroChave.textContent = erro instanceof Conflito ? 'A loja mudou depois que você começou este rascunho. Anote suas mudanças, descarte o rascunho e recarregue a página.'
      : codigo === 401 ? 'O GitHub não aceitou a chave. Confira se copiou inteira e se não venceu.'
        : codigo === 403 || codigo === 404 ? `A chave não tem permissão para gravar em ${site.repositorio}. Veja como criar, logo abaixo.`
          : codigo === 409 || codigo === 422 ? 'Alguém publicou no mesmo instante. Tente de novo.'
            : 'Não deu para publicar. Seu rascunho continua aqui; confira a internet e tente de novo.';
  }
  botao.removeAttribute('aria-disabled');
  botao.textContent = 'Publicar agora';
});

/* ---------- ao abrir ---------- */

const noAr = await baixarCatalogo();
if (noAr) publicado = noAr;
// o site leva um minuto para mudar: até lá vale o que este aparelho acabou de publicar
try { const meu = sanear(JSON.parse(localStorage.getItem(ULTIMO) ?? 'null')); if (meu && meu.atualizadoEm > publicado.atualizadoEm) publicado = meu; } catch { /* fica o do site */ }
const r = lerRascunho();
atual = r?.catalogo ?? publicado;
base = r?.base ?? publicado.atualizadoEm;
novo.disabled = false;
mostrar(noAr ? undefined : 'Sem internet. Esta lista pode estar velha.');
