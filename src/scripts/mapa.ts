import { aoMudarCidade, carregarCidades, guardarCidade, lerCidade, type Cidade, type CidadeNoMapa } from './cidade';

const mapa = document.querySelector<HTMLElement>('[data-mapa]')!;
const svg = mapa.querySelector('svg')!;
const acesa = svg.querySelector<SVGPathElement>('.acesa')!;
const clarao = svg.querySelector<SVGCircleElement>('.clarao')!;
const etiqueta = mapa.querySelector<HTMLElement>('.etiqueta')!;
const { width: L, height: A } = svg.viewBox.baseVal;

let cidades: CidadeNoMapa[] = [];
let vista: CidadeNoMapa | undefined;
const preparar = async () => (cidades.length ? cidades : (cidades = await carregarCidades()));

function mostrar(cidade: CidadeNoMapa | undefined, estado: 'previa' | 'acesa') {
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
  etiqueta.classList.toggle('embaixo', cidade.y < 90);
  if (estado === 'acesa') { delete mapa.dataset.estado; void mapa.offsetWidth; } // a pedra cai de novo a cada escolha
  mapa.dataset.estado = estado;
}

async function acender(cidade: Cidade | null) {
  if (!cidade) return mostrar(undefined, 'acesa');
  await preparar();
  mostrar(cidades.find((c) => c.c === cidade.c), 'acesa');
}

/** A pedra sob o dedo; no rejunte ou logo fora do mapa, a de centro mais próximo. */
function sob(e: PointerEvent): CidadeNoMapa | undefined {
  const codigo = document.elementFromPoint(e.clientX, e.clientY)?.getAttribute('data-c');
  if (codigo) return cidades.find((c) => c.c === Number(codigo));
  const r = svg.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * L, y = ((e.clientY - r.top) / r.height) * A;
  let perto: CidadeNoMapa | undefined, menor = 45 ** 2;
  for (const c of cidades) {
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < menor) { menor = d; perto = c; }
  }
  return perto;
}

mapa.addEventListener('pointerenter', () => void preparar());
mapa.addEventListener('pointerdown', async (e) => { await preparar(); mostrar(sob(e), 'previa'); });
mapa.addEventListener('pointermove', (e) => { if (cidades.length && (e.pointerType === 'mouse' || e.buttons)) mostrar(sob(e), 'previa'); });
mapa.addEventListener('pointerup', async (e) => {
  await preparar();
  const cidade = sob(e);
  if (!cidade) return;
  guardarCidade(cidade);
  navigator.vibrate?.(12);
});
for (const fim of ['pointercancel', 'pointerleave']) mapa.addEventListener(fim, () => void acender(lerCidade()));

aoMudarCidade((c) => void acender(c));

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
let parado = Boolean(lerCidade());
const parar = () => { if (!parado) { parado = true; void acender(lerCidade()); } };
if (!parado && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  mapa.addEventListener('pointerdown', () => (parado = true), { once: true, capture: true });
  mapa.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') parado = true; }, { once: true, capture: true });
  document.addEventListener('focusin', (e) => { if ((e.target as Element).matches('input')) parar(); }, { once: true });
  setTimeout(() => { if (!parado && !document.hidden) void convidar(); }, 1700);
}
