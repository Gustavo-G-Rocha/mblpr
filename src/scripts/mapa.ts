import { aoMudarCidade, carregarCidades, guardarCidade, lerCidade, type CidadeNoMapa } from './cidade';

const mapa = document.querySelector<HTMLElement>('[data-mapa]')!;
const svg = mapa.querySelector('svg')!;
const acesa = svg.querySelector<SVGPathElement>('.acesa')!;
const clarao = svg.querySelector<SVGCircleElement>('.clarao')!;
const etiqueta = mapa.querySelector<HTMLElement>('.etiqueta')!;
const { width: L, height: A } = svg.viewBox.baseVal;

let cidades: CidadeNoMapa[] = [];
let vista: CidadeNoMapa | undefined;
let parado = false; // o convite só roda até alguém mexer
/** Sem rede, a lista fica vazia e o próximo toque tenta de novo. */
const preparar = async () => { if (!cidades.length) cidades = await carregarCidades().catch(() => []); };

function mostrar(cidade: CidadeNoMapa | undefined, estado: 'previa' | 'acesa', dedo = false) {
  if (vista === cidade && mapa.dataset.estado === estado) return;
  vista = cidade;
  etiqueta.hidden = !cidade;
  if (!cidade) { delete mapa.dataset.estado; return; }
  acesa.setAttribute('d', svg.querySelector(`[data-c="${cidade.c}"]`)!.getAttribute('d')!);
  clarao.setAttribute('cx', String(cidade.x));
  clarao.setAttribute('cy', String(cidade.y));
  etiqueta.textContent = cidade.n;
  etiqueta.style.setProperty('--x', String(cidade.x / L));
  etiqueta.style.setProperty('--y', String(cidade.y / A));
  etiqueta.classList.toggle('embaixo', !dedo && cidade.y < 90);
  if (estado === 'acesa') { // a pedra salta e bate; o nome espera em cima e desce junto
    delete mapa.dataset.estado;
    etiqueta.classList.toggle('alta', !etiqueta.classList.contains('embaixo'));
    void mapa.offsetWidth;
  }
  mapa.dataset.estado = estado;
  etiqueta.classList.toggle('alta', dedo); // acima do polegar; ao soltar, desce até a pedra
}

let montou = false; // ao abrir, a pedra guardada espera a calçada chegar até ela
/** O mapa em repouso: a cidade guardada acesa, ou nenhuma. */
async function repousar() {
  if (lerCidade()) await preparar();
  if (!montou) {
    montou = true;
    const meu = gesto;
    await Promise.allSettled(svg.querySelector('.pedras')!.getAnimations({ subtree: true }).map((a) => a.finished));
    if (meu !== gesto) return; // a pessoa já está com o dedo no mapa
  }
  const guardada = lerCidade(); // pode ter mudado enquanto a lista vinha
  mostrar(guardada ? cidades.find((c) => c.c === guardada.c) : undefined, 'acesa');
}

/** Onde o dedo está, já na medida do mapa: a lista pode chegar depois de a página rolar. */
function ponto(e: MouseEvent) {
  const r = svg.getBoundingClientRect();
  return {
    codigo: Number(document.elementFromPoint(e.clientX, e.clientY)?.getAttribute('data-c')),
    x: ((e.clientX - r.left) / r.width) * L,
    y: ((e.clientY - r.top) / r.height) * A,
  };
}

/** A pedra daquele ponto; no rejunte ou logo fora do mapa, a de centro mais próximo. */
function pedra({ codigo, x, y }: ReturnType<typeof ponto>) {
  if (codigo) return cidades.find((c) => c.c === codigo);
  let perto: CidadeNoMapa | undefined, menor = 45 ** 2;
  for (const c of cidades) {
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < menor) { menor = d; perto = c; }
  }
  return perto;
}

let gesto = 0; // muda quando o dedo sai: uma prévia atrasada não acende depois disso
async function espiar(e: PointerEvent) {
  const meu = ++gesto, onde = ponto(e), dedo = e.pointerType !== 'mouse';
  await preparar();
  // o dedo espera um instante: quem só vai rolar a página não vê pedra piscar
  const falta = dedo ? 90 - (performance.now() - inicio.hora) : 0;
  if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
  if (meu === gesto) mostrar(pedra(onde), 'previa', dedo);
}
async function escolher(e: MouseEvent) {
  gesto++;
  const onde = ponto(e), mirada = mapa.dataset.estado === 'previa' ? vista : undefined;
  await preparar();
  const cidade = mirada ?? pedra(onde); // vale o nome que está à vista
  if (!cidade) return;
  guardarCidade(cidade);
  navigator.vibrate?.(12);
}

// Toque rápido: quem decide é o navegador, pelo click. Encostar para frear a rolagem ou abrir a pinça não escolhe cidade.
// Segurar, ou correr o dedo para o lado, é mirar: o nome acompanha o dedo e soltar escolhe. Esses gestos podem não gerar click.
let inicio = { x: 0, y: 0, hora: 0 }, rolou = -1000, freou = false, mirou = false;
const segurou = () => !freou && performance.now() - inicio.hora > 400;
addEventListener('scroll', () => { rolou = performance.now(); }, { passive: true });
mapa.addEventListener('touchmove', (e) => {
  if (e.cancelable && e.touches.length === 1 && segurou()) e.preventDefault(); // quem está mirando não rola a página
}, { passive: false });
// só o primeiro dedo conta: o segundo é pinça
for (const tipo of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'] as const) {
  mapa.addEventListener(tipo, (e) => { if (!e.isPrimary) e.stopImmediatePropagation(); });
}
mapa.addEventListener('pointerdown', (e) => {
  parado = true;
  mirou = false;
  freou = performance.now() - rolou < 200;
  inicio = { x: e.clientX, y: e.clientY, hora: performance.now() };
  void espiar(e);
});
mapa.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') parado = true;
  if (e.pointerType === 'mouse' || e.buttons) void espiar(e);
});
mapa.addEventListener('pointerup', (e) => {
  const andou = !freou && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 16;
  if (e.pointerType === 'mouse' || !(andou || segurou())) return;
  mirou = true;
  void escolher(e);
});
mapa.addEventListener('click', (e) => { if (!mirou) void escolher(e); });
for (const fim of ['pointercancel', 'pointerleave']) mapa.addEventListener(fim, () => { gesto++; void repousar(); });

aoMudarCidade((c) => { if (c) parado = true; void repousar(); });
void preparar(); // o primeiro toque já encontra a lista

/** Convite: quando a calçada termina de assentar, quatro cidades de regiões diferentes acendem e o mapa volta ao repouso. Menos de cinco segundos. */
async function convidar() {
  await preparar();
  const regioes = [41, 42, 43, 44, 45, 46].sort(() => Math.random() - 0.5).slice(0, 4);
  for (const r of regioes) {
    const daqui = cidades.filter((c) => c.r === r);
    if (parado) return;
    mostrar(daqui[Math.floor(Math.random() * daqui.length)], 'acesa');
    await new Promise((ok) => setTimeout(ok, 1100));
  }
  if (!parado) mostrar(undefined, 'acesa');
}
if (!parado && !mapa.classList.contains('pronto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // quem vai digitar a cidade não pode ver o mapa acender outra
  document.addEventListener('focusin', (e) => {
    if (parado || !(e.target as Element).matches('input')) return;
    parado = true;
    void repousar();
  });
  setTimeout(() => { if (!parado && !document.hidden) void convidar(); }, 1700);
}
