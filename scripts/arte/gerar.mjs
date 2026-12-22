// Gera toda a arte do site a partir das cenas. Rode com: npm run arte
import { mkdirSync, writeFileSync } from 'node:fs';
import { Delaunay } from 'd3-delaunay';
import recorte from 'polygon-clipping';
import { caminhoDe, cena, centro, desenhar, poligono, recuar, sorteio, svg } from './mosaico.mjs';
import { montarMapa } from './mapa.mjs';
import { araucaria, araucariaClara, carta, FRISO, friso, galho, PALETA, passaro, pernas, pinhaoNoBico, respingos, rosacea, SELO, selos } from './cenas.mjs';
import { letreiro } from './letras.mjs';

const PUB = 'public/arte', FONTE = 'src/arte';
mkdirSync(PUB, { recursive: true });
mkdirSync(FONTE, { recursive: true });
const salvar = (caminho, texto) => { writeFileSync(caminho, texto); console.log(caminho.padEnd(34), `${(texto.length / 1024).toFixed(1)} KB`); };

/* ---------- malhas de pedra ---------- */

/** Células de um ladrilho que se repete sem emenda (sementes num toro, replicadas 3x3). */
function toro({ L, A, colunas, irregular = 0.66, semente }) {
  const rnd = sorteio(semente), lado = L / colunas;
  let linhas = Math.round(A / (lado * 0.9));
  if (linhas % 2) linhas++;
  const passo = A / linhas, base = [];
  for (let l = 0; l < linhas; l++) for (let c = 0; c < colunas; c++) {
    base.push([(c + (l % 2) * 0.5) * lado + (rnd() - 0.5) * lado * irregular, l * passo + (rnd() - 0.5) * lado * irregular]);
  }
  const pts = [];
  for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) for (const [x, y] of base) pts.push([x + dx * L, y + dy * A]);
  const v = Delaunay.from(pts).voronoi([-L, -A, 2 * L, 2 * A]);
  return base.map((_, i) => v.cellPolygon(4 * base.length + i)).filter(Boolean);
}

const repetir = (anel, L, A, eixoY = true) => {
  const xs = anel.map((p) => p[0]), ys = anel.map((p) => p[1]), saida = [];
  for (const dx of [-L, 0, L]) for (const dy of eixoY ? [-A, 0, A] : [0]) {
    if (Math.max(...xs) + dx <= 0 || Math.min(...xs) + dx >= L || Math.max(...ys) + dy <= 0 || Math.min(...ys) + dy >= A) continue;
    saida.push(anel.map(([x, y]) => [x + dx, y + dy]));
  }
  return saida;
};

const TONS_CHAO = ['#0B2A5C', '#0C2D63', '#0A2756', '#0D3069', '#0B2A5C'];
const REJUNTE = '#071C40';

/** Ladrilho que se repete sem emenda. É o chão do site e, com outras cores, a borda do envelope. */
function ladrilho({ L, colunas, tons, semente }) {
  const A = L, rnd = sorteio(semente), grupos = new Map();
  for (const cel of toro({ L, A, colunas, semente })) {
    const tom = tons[Math.floor(rnd() * tons.length)], a = recuar(cel, 0.8);
    if (!a) continue;
    if (!grupos.has(tom)) grupos.set(tom, []);
    for (const r of repetir(a, L, A)) grupos.get(tom).push(caminhoDe(r));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}"><path fill="${REJUNTE}" d="M0 0h${L}v${A}H0z"/>${[...grupos].map(([t, d]) => `<path fill="${t}" d="${d.join('')}"/>`).join('')}</svg>\n`;
}

/**
 * Fim de calçada: as pedras vão rareando até sobrar o chão claro.
 * As primeiras fiadas ficam por cima do ladrilho (sobreposição de BORDA_SOBRE px) para esconder a emenda.
 */
const BORDA_SOBRE = 56;
function borda() {
  const L = 840, A = 176, rnd = sorteio(23), rejunte = [], tons = new Map();
  for (const cel of toro({ L, A: A * 2, colunas: 32, semente: 9 })) {
    const ys = cel.map((p) => p[1]), [, cy] = centro(cel);
    if (Math.min(...ys) < 2 || Math.max(...ys) > A - 2) continue;
    const cheio = BORDA_SOBRE + 20;
    if (cy > cheio && rnd() > 1 - ((cy - cheio) / (A - cheio - 6)) ** 0.75) continue;
    const a = recuar(cel, 0.8);
    if (!a) continue;
    const tom = TONS_CHAO[Math.floor(rnd() * TONS_CHAO.length)];
    if (!tons.has(tom)) tons.set(tom, []);
    for (const r of repetir(cel, L, A, false)) rejunte.push(caminhoDe(r));
    for (const r of repetir(a, L, A, false)) tons.get(tom).push(caminhoDe(r));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}"><path fill="${REJUNTE}" stroke="${REJUNTE}" stroke-width="1.6" stroke-linejoin="round" d="${rejunte.join('')}"/>${[...tons].map(([t, d]) => `<path fill="${t}" d="${d.join('')}"/>`).join('')}</svg>\n`;
}

/* ---------- papel de selo com picote ---------- */

function picote(w, h, passo = 17, r = 5.2) {
  const nx = Math.round(w / passo), ny = Math.round(h / passo), px = w / nx, py = h / ny;
  let d = 'M0 0';
  for (let i = 0; i < nx; i++) d += `H${((i + 0.5) * px - r).toFixed(1)}a${r} ${r} 0 0 0 ${2 * r} 0`;
  d += `H${w}`;
  for (let i = 0; i < ny; i++) d += `V${((i + 0.5) * py - r).toFixed(1)}a${r} ${r} 0 0 0 0 ${2 * r}`;
  d += `V${h}`;
  for (let i = nx - 1; i >= 0; i--) d += `H${((i + 0.5) * px + r).toFixed(1)}a${r} ${r} 0 0 0 ${-2 * r} 0`;
  d += 'H0';
  for (let i = ny - 1; i >= 0; i--) d += `V${((i + 0.5) * py + r).toFixed(1)}a${r} ${r} 0 0 0 0 ${-2 * r}`;
  return d + 'Z';
}

const M = 20; // margem branca do selo
function selo(camadas) {
  const w = SELO.w + M * 2, h = SELO.h + M * 2;
  return svg(w, h, `<path fill="#FFFDF8" d="${picote(w, h)}"/><g transform="translate(${M} ${M})"><path fill="#FFFDF8" d="M0 0h${SELO.w}v${SELO.h}H0z"/>${desenhar(cena(camadas, { folga: 0.7 }), PALETA)}</g>`);
}

/* ---------- adesivo: contorno branco em volta da silhueta ---------- */

const contornoDe = (camadas) => recorte.union(...camadas.map((c) => poligono(c.d))).flatMap((p) => caminhoDe(p[0])).join('');
const adesivo = (w, h, camadas, borda = 22, x = 0, y = 0) =>
  svg(w, h, `<g transform="translate(${x} ${y})"><path d="${contornoDe(camadas)}" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="${borda}" stroke-linejoin="round"/>${desenhar(cena(camadas, { folga: 0.8 }), PALETA)}</g>`);

/* ---------- pedra solta ---------- */

function pedraSolta() {
  const L = 560, A = 330, rnd = sorteio(41), tons = PALETA.calcario, grupos = new Map();
  let buraco = '', solta = '';
  let melhor = Infinity, alvo = null;
  const celulas = toro({ L, A, colunas: 8, semente: 14, irregular: 0.5 });
  for (const c of celulas) { const [x, y] = centro(c); const d = Math.hypot(x - 286, y - 196); if (d < melhor) { melhor = d; alvo = c; } }
  for (const c of celulas) {
    const [, cy] = centro(c);
    if (cy < 128) continue; // horizonte da calçada
    const a = recuar(c, 1.6);
    if (!a) continue;
    if (c === alvo) {
      buraco = `<path fill="${REJUNTE}" d="${caminhoDe(c)}"/>`;
      const [x, y] = centro(a);
      const giro = (-16 * Math.PI) / 180;
      const g = a.map(([px, py]) => [x + (px - x) * Math.cos(giro) * 1.04 - (py - y) * Math.sin(giro) + 6, y + (px - x) * Math.sin(giro) + (py - y) * Math.cos(giro) * 0.9 - 24]);
      solta = `<path fill="#CFC9BB" d="${caminhoDe(g.map(([px, py]) => [px + 1, py + 13]))}"/><path fill="#FFFDF8" d="${caminhoDe(g)}"/>`;
      continue;
    }
    const tom = tons[Math.floor(rnd() * tons.length)];
    if (!grupos.has(tom)) grupos.set(tom, []);
    for (const r of repetir(a, L, A, false)) grupos.get(tom).push(caminhoDe(r));
  }
  const agua = desenhar(cena(respingos, { folga: 0.5 }), PALETA);
  return svg(L, A, `${[...grupos].map(([t, d]) => `<path fill="${t}" d="${d.join('')}"/>`).join('')}${buraco}<g data-agua="">${agua}</g><g data-solta="">${solta}</g>`);
}

/* ---------- saída ---------- */

salvar(`${FONTE}/chao.svg`, ladrilho({ L: 420, colunas: 16, tons: TONS_CHAO, semente: 5 }));
salvar(`${FONTE}/correio.svg`, ladrilho({ L: 240, colunas: 16, tons: ['#0B2A5C', '#1E62C8', '#22CCDD', '#F7F5F0', '#F7F5F0', '#0B2A5C'], semente: 12 }));
salvar(`${FONTE}/trilha.svg`, ladrilho({ L: 160, colunas: 6, tons: ['#22CCDD', '#3AD6E5', '#1DBDCD'], semente: 21 }));
salvar(`${FONTE}/borda.svg`, borda());
for (const [k, c] of Object.entries(selos)) salvar(`${PUB}/selo-${k}.svg`, selo(c));

const ave = [...pernas, ...passaro];
salvar(`${PUB}/gralha-carta.svg`, svg(560, 486, desenhar(cena([...ave, ...carta], { folga: 0.8 }), PALETA)));
salvar(`${PUB}/adesivo-gralha.svg`, adesivo(510, 510, [...galho, ...ave, ...pinhaoNoBico], 26, 6, 16));
salvar(`${PUB}/adesivo-araucaria.svg`, adesivo(500, 560, araucaria, 24, 10, 10));
salvar(`${PUB}/rosacea.svg`, svg(300, 300, desenhar(cena(rosacea, { folga: 0.8 }), PALETA)));
salvar(`${FONTE}/araucaria.svg`, svg(480, 535, desenhar(cena(araucaria, { folga: 0.9 }), PALETA, { atributo: 'nivel' })));
salvar(`${FONTE}/araucaria-clara.svg`, svg(480, 522, desenhar(cena(araucariaClara, { folga: 0.9 }), PALETA, { atributo: 'nivel' })));
salvar(`${FONTE}/pedra-solta.svg`, pedraSolta());
salvar(`${FONTE}/friso.svg`, svg(FRISO.w, FRISO.h, desenhar(cena(friso, { folga: 0.7 }), PALETA), ` width="${FRISO.w}" height="${FRISO.h}"`));
const nome = letreiro(1000);
salvar(`${PUB}/parana.svg`, svg(nome.w, nome.h, desenhar(cena(nome.camadas, { folga: 1 }), PALETA)));

const mapa = montarMapa('dados/malha-municipios-pr.json');
salvar('src/data/mapa.json', JSON.stringify(mapa));
// Lista leve para o campo de busca: código, nome, região e centro no mapa.
salvar('src/data/cidades.json', JSON.stringify(mapa.cidades.map(({ c, n, r, x, y }) => [c, n, r, x, y])));

