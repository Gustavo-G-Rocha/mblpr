// A loja: confere o catálogo, abre as peças, cuida do carrinho e monta o pedido.
import { catalogo as daPagina } from '../data/loja';
import { reais, type Catalogo } from '../lib/catalogo';
import { calcularFrete, formatarCep, limparCep, type Frete } from '../lib/frete';
import { pedido } from '../lib/mensagens';
import { daSecao, esc, figura, mureta } from '../lib/vitrine';
import { linhas, MAXIMO, somar } from './carrinho';
import { baixarCatalogo, lerRascunho } from './catalogo';
import { abrirConversa } from './conversa';
import './folhas';

const um = <T extends Element = HTMLElement>(seletor: string, dentro: ParentNode = document) => dentro.querySelector<T>(seletor)!;
const rascunho = new URLSearchParams(location.search).has('rascunho') ? lerRascunho() : null;
let catalogo: Catalogo = rascunho?.catalogo ?? daPagina;
um('[data-rascunho]').hidden = !rascunho;

/* ---------- mureta ---------- */

const listas = [...document.querySelectorAll<HTMLElement>('.mureta')];
const botaoDe = (lista: HTMLElement) => um<HTMLButtonElement>(`[data-mais][aria-controls="${lista.id}"]`);
const escondidas = (lista: HTMLElement) => [...lista.children].filter((li) => getComputedStyle(li).display === 'none');
const rotular = () => listas.forEach((lista) => { // "Mostrar mais" só aparece quando há peça escondida
  const n = lista.closest('section')!.hidden ? 0 : escondidas(lista).length, botao = botaoDe(lista);
  botao.hidden = !n;
  botao.textContent = `Mostrar mais ${n}`;
});
for (const lista of listas) botaoDe(lista).addEventListener('click', () => {
  const primeira = escondidas(lista)[0];
  delete lista.dataset.recolhida;
  botaoDe(lista).hidden = true;
  primeira?.querySelector('a')?.focus();
});
matchMedia('(min-width: 62rem)').addEventListener('change', rotular);

// a peça cai na mureta quando um terço dela passa das abas
const abas = document.querySelector<HTMLElement>('.abas')?.offsetHeight ?? 0;
const chao = new IntersectionObserver((entradas) => {
  for (const { isIntersecting, target } of entradas) {
    if (!isIntersecting) continue;
    chao.unobserve(target);
    target.closest('li')!.classList.add('assentou');
  }
}, { rootMargin: `0px 0px ${-abas}px 0px`, threshold: 0.33 });
const observar = () => { for (const t of document.querySelectorAll('.mureta .peca')) chao.observe(t); };

function redesenhar() {
  chao.disconnect();
  for (const lista of listas) {
    const itens = daSecao(catalogo, lista.dataset.secao!), secao = lista.closest('section')!;
    lista.innerHTML = mureta(itens);
    lista.toggleAttribute('data-recolhida', itens.length > 8);
    secao.hidden = !itens.length;
    um(`.trilho a[href="#${secao.id}"]`).parentElement!.hidden = !itens.length;
  }
}

/* ---------- peça ---------- */

const folha = um<HTMLDialogElement>('#peca'), ficha = um<HTMLFormElement>('form', folha), erro = um('#erro-tamanho');
const abrir = um('[data-abrir-carrinho]'), anuncio = um('[data-anuncio]');
let aberta = '', qtd = 1;
const contar = (n: number) => { qtd = Math.min(MAXIMO, Math.max(1, n)); um('[data-qtd]', folha).textContent = String(qtd); };

function abrirPeca(slug: string) {
  const p = catalogo.produtos.find((x) => x.slug === slug);
  if (!p || folha.open) return;
  aberta = slug;
  erro.textContent = '';
  contar(1);
  um('[data-figura]', folha).innerHTML = figura(p, daSecao(catalogo, p.secao).indexOf(p), 'figura');
  um('h2', folha).textContent = p.nome;
  um('[data-detalhe]', folha).textContent = p.detalhe ?? '';
  um('[data-preco]', folha).textContent = p.esgotado ? `${reais(p.preco)}, esgotado` : reais(p.preco);
  um('[data-tamanhos]', folha).hidden = !p.tamanhos.length;
  um('.lista', folha).innerHTML = p.tamanhos.map((t) => `<label class="escolha"><input type="radio" name="tamanho" value="${esc(t)}">${esc(t)}</label>`).join('');
  um('.fim', folha).hidden = Boolean(p.esgotado);
  folha.showModal();
}
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLElement>('[data-peca]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  abrirPeca(link.dataset.peca!);
});
ficha.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-passo]'); if (b) contar(qtd + Number(b.dataset.passo)); });
ficha.addEventListener('change', () => { erro.textContent = ''; });

/** O quadrado da peça voa até o botão do carrinho. */
function voar() {
  const de = um('.figura', folha), a = de.getBoundingClientRect(), b = abrir.getBoundingClientRect();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || b.bottom < 0) return;
  const copia = de.cloneNode() as HTMLElement;
  copia.setAttribute('style', `${copia.getAttribute('style') ?? ''};position:fixed;z-index:40;pointer-events:none;object-fit:cover;background:var(--cor);left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`);
  document.body.append(copia);
  const x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2;
  copia.animate([{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(0.15)` }], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }).onfinish = () => {
    copia.remove();
    abrir.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
  };
}
ficha.addEventListener('submit', (e) => {
  e.preventDefault();
  const p = catalogo.produtos.find((x) => x.slug === aberta)!, tamanho = String(new FormData(ficha).get('tamanho') ?? '');
  if (p.tamanhos.length && !tamanho) {
    erro.textContent = 'Escolha o tamanho.';
    return um<HTMLInputElement>('[name="tamanho"]', ficha).focus();
  }
  somar(p.slug, tamanho, qtd);
  voar();
  folha.close();
  atualizar();
  anuncio.textContent = `${p.nome} no carrinho.`;
});

/* ---------- carrinho ---------- */

const sacola = um<HTMLDialogElement>('#carrinho'), form = um<HTMLFormElement>('form', sacola), cep = um<HTMLInputElement>('#cep'), erroCep = um('#erro-cep');
const CEP = 'mblpr:cep';
try { cep.value = formatarCep(localStorage.getItem(CEP) ?? ''); } catch { /* sem memória no aparelho, o campo começa vazio */ }
let frete: Frete | null = null, servico = 'PAC';
const escolhido = () => frete?.opcoes.find((o) => o.id === servico);
const icone = (d: string) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;

function atualizar() {
  const itens = linhas(catalogo), soma = itens.reduce((s, i) => s + i.qtd * i.produto.preco, 0);
  um('[data-quantas]').textContent = String(itens.reduce((s, i) => s + i.qtd, 0));
  um('[data-vazio]', sacola).hidden = itens.length > 0;
  form.hidden = !itens.length;
  um('[data-linhas]', form).innerHTML = itens.map((i) => {
    const nome = esc(i.produto.nome), passo = (n: number, rotulo: string, d: string) => `<button type="button" data-passo="${n}" aria-label="${rotulo} ${nome}"${n > 0 && i.qtd >= MAXIMO ? ' disabled' : ''}>${icone(d)}</button>`;
    return `<li data-slug="${i.slug}" data-tamanho="${esc(i.tamanho)}">${figura(i.produto, daSecao(catalogo, i.produto.secao).indexOf(i.produto), 'figura')}
      <div><b>${nome}</b>${i.tamanho && `Tamanho ${esc(i.tamanho)}`}</div><span class="valor">${reais(i.qtd * i.produto.preco)}</span>
      <div class="mexer"><div class="conta" role="group" aria-label="Quantidade">${passo(-1, 'Diminuir', 'M5 12h14')}<output>${i.qtd}</output>${passo(1, 'Aumentar', 'M12 5v14M5 12h14')}</div><button type="button" class="tirar" data-passo="${-i.qtd}" aria-label="Tirar ${nome}">Tirar</button></div></li>`;
  }).join('');
  frete = calcularFrete(cep.value, itens.flatMap((i) => Array(i.qtd).fill(i.produto.pacote)));
  um('[data-fretes]', form).hidden = !frete;
  if (frete) {
    um('[data-destino]', form).textContent = `Entrega na região de ${frete.cidade}`;
    um('.opcoes', form).innerHTML = frete.opcoes.map((o) => `<label class="escolha"><input type="radio" name="servico" value="${o.id}"${o.id === servico ? ' checked' : ''}><span>${o.id} ${reais(o.preco)}<small>uns ${o.dias} dias úteis</small></span></label>`).join('');
  }
  totalizar(soma);
}
function totalizar(soma = linhas(catalogo).reduce((s, i) => s + i.qtd * i.produto.preco, 0)) {
  const o = escolhido();
  um('[data-soma]', form).textContent = reais(soma);
  um('[data-frete]', form).textContent = o ? reais(o.preco) : 'Digite o CEP';
  um('[data-total]', form).textContent = reais(soma + (o?.preco ?? 0));
}

abrir.addEventListener('click', () => { atualizar(); sacola.showModal(); });
um('[data-linhas]', form).addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-passo]');
  if (!b) return;
  const { slug, tamanho } = b.closest<HTMLElement>('li')!.dataset, rotulo = b.getAttribute('aria-label')!;
  somar(slug!, tamanho!, Number(b.dataset.passo));
  atualizar();
  // a lista foi refeita: devolve o foco ao mesmo botão ou, se a peça saiu, ao título
  const mesmo = [...document.querySelectorAll<HTMLElement>(`#carrinho li[data-slug="${slug}"]`)].find((li) => li.dataset.tamanho === tamanho)?.querySelector<HTMLElement>(`[aria-label="${CSS.escape(rotulo)}"]`);
  (mesmo ?? um('#carrinho-titulo')).focus();
});
cep.addEventListener('input', () => {
  cep.value = formatarCep(cep.value);
  const cheio = limparCep(cep.value).length === 8;
  erroCep.textContent = '';
  cep.removeAttribute('aria-invalid');
  try { if (cheio) localStorage.setItem(CEP, cep.value); else if (!cep.value) localStorage.removeItem(CEP); } catch { /* só não lembra na próxima */ }
  atualizar();
  if (cheio && !frete) reclamar('Não achei esse CEP. Confira os números.');
});
function reclamar(texto: string) {
  erroCep.textContent = texto;
  cep.setAttribute('aria-invalid', 'true');
}
form.addEventListener('change', (e) => {
  const alvo = e.target as HTMLInputElement;
  if (alvo.name === 'servico') { servico = alvo.value; totalizar(); }
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const o = escolhido();
  if (!o) { reclamar('Digite o CEP para calcular o frete.'); return cep.focus(); }
  const itens = linhas(catalogo).map(({ produto: p, tamanho, qtd: n }) => ({ nome: p.nome, preco: p.preco, tamanho, qtd: n }));
  sacola.close(); // a mensagem pronta toma o lugar desta folha
  abrirConversa(pedido({ nome: String(new FormData(form).get('nome') ?? ''), itens, cep: cep.value, frete: o }));
});

/* ---------- ao abrir ---------- */

if (rascunho) redesenhar();
rotular();
observar();
atualizar();
const pelaAncora = () => { if (location.hash.startsWith('#peca-')) abrirPeca(location.hash.slice(6)); };
pelaAncora();
addEventListener('hashchange', pelaAncora);
addEventListener('pageshow', (e) => { if (e.persisted) atualizar(); });
addEventListener('storage', () => atualizar()); // outra aba mexeu no carrinho
if (!rascunho) void baixarCatalogo().then((novo) => {
  if (!novo || novo.atualizadoEm === catalogo.atualizadoEm) return;
  catalogo = novo;
  redesenhar();
  rotular();
  observar();
  atualizar();
  pelaAncora(); // a peça do link pode ter acabado de chegar
});
