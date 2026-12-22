// Motor de petit-pavé: recebe silhuetas e devolve pedras irregulares com rejunte.
// Tudo é determinístico (semente fixa), então gerar de novo dá o mesmo desenho.
import { Delaunay } from 'd3-delaunay';
import recorte from 'polygon-clipping';

/** Gerador pseudoaleatório com semente (mulberry32). */
export function sorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- caminho SVG -> polígono ---------- */

const TOKENS = /([MmLlHhVvCcSsQqTtZz])|(-?\d*\.?\d+(?:e[-+]?\d+)?)/g;

/** Converte um atributo "d" (M L H V C S Q T Z) em anéis de pontos. */
export function aneis(d, passos = 14) {
  const lista = [];
  let anel = [];
  let x = 0, y = 0, x0 = 0, y0 = 0, cx = null, cy = null, qx = null, qy = null;
  const itens = [...d.matchAll(TOKENS)].map((m) => m[1] ?? Number(m[2]));
  let i = 0, cmd = '';
  const num = () => itens[i++];
  const fechar = () => { if (anel.length > 2) lista.push(anel); anel = []; };
  while (i < itens.length) {
    if (typeof itens[i] === 'string') cmd = itens[i++];
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0, by = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
        fechar();
        x = num() + bx; y = num() + by; x0 = x; y0 = y; anel.push([x, y]);
        cmd = rel ? 'l' : 'L';
        break;
      case 'L': x = num() + bx; y = num() + by; anel.push([x, y]); break;
      case 'H': x = num() + bx; anel.push([x, y]); break;
      case 'V': y = num() + by; anel.push([x, y]); break;
      case 'C': case 'S': {
        let x1, y1;
        if (cmd.toUpperCase() === 'C') { x1 = num() + bx; y1 = num() + by; }
        else { x1 = cx === null ? x : 2 * x - cx; y1 = cy === null ? y : 2 * y - cy; }
        const x2 = num() + bx, y2 = num() + by, x3 = num() + bx, y3 = num() + by;
        for (let k = 1; k <= passos; k++) {
          const t = k / passos, u = 1 - t;
          anel.push([
            u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
            u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
          ]);
        }
        cx = x2; cy = y2; x = x3; y = y3; qx = qy = null;
        continue;
      }
      case 'Q': case 'T': {
        let x1, y1;
        if (cmd.toUpperCase() === 'Q') { x1 = num() + bx; y1 = num() + by; }
        else { x1 = qx === null ? x : 2 * x - qx; y1 = qy === null ? y : 2 * y - qy; }
        const x2 = num() + bx, y2 = num() + by;
        for (let k = 1; k <= passos; k++) {
          const t = k / passos, u = 1 - t;
          anel.push([u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2]);
        }
        qx = x1; qy = y1; x = x2; y = y2; cx = cy = null;
        continue;
      }
      case 'Z': x = x0; y = y0; fechar(); break;
      default: throw new Error(`Comando SVG sem suporte: ${cmd}`);
    }
    cx = cy = qx = qy = null;
  }
  fechar();
  return lista;
}

/** Une todos os anéis de um caminho (furos: use "menos" na camada). */
export const poligono = (d) => recorte.union(...aneis(d).map((a) => [[a]]));

/** Aplica escala, rotação (graus) e translação a um caminho e devolve o caminho em pontos. */
export function transformar(d, { x = 0, y = 0, escala = 1, escalaX = escala, escalaY = escala, giro = 0 } = {}) {
  const r = (giro * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return aneis(d).map((a) => 'M' + a.map(([px, py]) => {
    const ex = px * escalaX, ey = py * escalaY;
    return `${(ex * c - ey * s + x).toFixed(2)} ${(ex * s + ey * c + y).toFixed(2)}`;
  }).join('L') + 'Z').join('');
}

/* ---------- geometria de apoio ---------- */

export function area(anel) {
  let s = 0;
  for (let i = 0, n = anel.length; i < n; i++) {
    const [ax, ay] = anel[i], [bx, by] = anel[(i + 1) % n];
    s += ax * by - bx * ay;
  }
  return s / 2;
}

export function centro(anel) {
  let s = 0, cx = 0, cy = 0;
  for (let i = 0, n = anel.length; i < n; i++) {
    const [ax, ay] = anel[i], [bx, by] = anel[(i + 1) % n];
    const f = ax * by - bx * ay;
    s += f; cx += (ax + bx) * f; cy += (ay + by) * f;
  }
  return Math.abs(s) < 1e-9 ? anel[0] : [cx / (3 * s), cy / (3 * s)];
}

const limpar = (anel) => {
  const p = anel.slice();
  if (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
  return p.filter((a, i) => {
    const b = p[(i + 1) % p.length];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05;
  });
};

/** Recua cada aresta para dentro: é o rejunte entre as pedras. */
export function recuar(anelBruto, folga) {
  const p = limpar(anelBruto);
  const n = p.length;
  if (n < 3) return null;
  const sinal = Math.sign(area(p)) || 1;
  const linhas = p.map((a, i) => {
    const b = p[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const nx = (-dy / l) * sinal * folga, ny = (dx / l) * sinal * folga;
    return { x: a[0] + nx, y: a[1] + ny, dx, dy };
  });
  const saida = linhas.map((l2, i) => {
    const l1 = linhas[(i - 1 + n) % n];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) return [l2.x, l2.y];
    const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
    const q = [l1.x + l1.dx * t, l1.y + l1.dy * t];
    // quina muito aguda: segura o vértice perto do original
    const o = p[i], dist = Math.hypot(q[0] - o[0], q[1] - o[1]);
    return dist > folga * 3 ? [o[0] + ((q[0] - o[0]) / dist) * folga * 3, o[1] + ((q[1] - o[1]) / dist) * folga * 3] : q;
  });
  const a0 = area(p), a1 = area(saida);
  return Math.sign(a1) === Math.sign(a0) && Math.abs(a1) < Math.abs(a0) ? saida : null;
}

/* ---------- pedras ---------- */

function caixa(multi) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pol of multi) for (const [x, y] of pol[0]) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
}

/** Malha de sementes em fiadas desencontradas com variação, como o calceteiro assenta. */
function sementes([x0, y0, x1, y1], lado, rnd, irregular) {
  const pts = [];
  const passoY = lado * 0.92;
  let linha = 0;
  for (let y = y0 - lado; y <= y1 + lado; y += passoY, linha++) {
    const desloca = (linha % 2) * lado * 0.5;
    for (let x = x0 - lado + desloca; x <= x1 + lado; x += lado) {
      pts.push([x + (rnd() - 0.5) * lado * irregular, y + (rnd() - 0.5) * lado * irregular]);
    }
  }
  return pts;
}

/**
 * Preenche uma região com pedras.
 * @returns {{anel:number[][], c:number[], a:number}[]}
 */
export function calcar(regiao, { lado = 12, folga = 0.7, irregular = 0.62, semente = 1, minimo = 0.1 } = {}) {
  if (!regiao.length) return [];
  const rnd = sorteio(semente);
  const cx = caixa(regiao);
  const pts = sementes(cx, lado, rnd, irregular);
  const margem = lado * 3;
  const vor = Delaunay.from(pts).voronoi([cx[0] - margem, cx[1] - margem, cx[2] + margem, cx[3] + margem]);
  const areaMedia = lado * lado * 0.92;
  const pedras = [];
  for (let i = 0; i < pts.length; i++) {
    const cel = vor.cellPolygon(i);
    if (!cel) continue;
    for (const pol of recorte.intersection([cel], regiao)) {
      const anel = recuar(pol[0], folga);
      if (!anel) continue;
      const a = Math.abs(area(anel));
      if (a < areaMedia * minimo) continue;
      pedras.push({ anel, c: centro(anel), a });
    }
  }
  return pedras;
}

/**
 * Monta uma cena: camadas de trás para a frente, cada uma recortada pelas da frente.
 * camada = { d, cor: 'chave da paleta', lado?, folga?, irregular?, menos?: d[], nivel? }
 */
export function cena(camadas, padrao = {}) {
  const formas = camadas.map((c) => {
    let f = poligono(c.d);
    if (c.menos?.length) f = recorte.difference(f, ...c.menos.map(poligono));
    if (c.dentro) f = recorte.intersection(f, poligono(c.dentro));
    return f;
  });
  const saida = [];
  camadas.forEach((c, i) => {
    const acima = formas.slice(i + 1).filter((f) => f.length);
    const regiao = acima.length ? recorte.difference(formas[i], ...acima) : formas[i];
    const pedras = calcar(regiao, { ...padrao, semente: 100 + i * 17, ...c });
    for (const p of pedras) saida.push({ ...p, cor: c.cor, nivel: c.nivel });
  });
  return saida;
}

const n1 = (v) => String(Math.round(v * 10) / 10);

export const caminhoDe = (anel) => {
  // coordenadas relativas: arquivo cerca de 35% menor
  let [px, py] = anel[0].map((v) => Math.round(v * 10) / 10);
  let d = `M${n1(px)} ${n1(py)}l`;
  const partes = [];
  for (let i = 1; i < anel.length; i++) {
    const x = Math.round(anel[i][0] * 10) / 10, y = Math.round(anel[i][1] * 10) / 10;
    partes.push(`${n1(x - px)} ${n1(y - py)}`);
    px = x; py = y;
  }
  return d + partes.join(' ').replace(/ -/g, '-') + 'z';
};

/** Agrupa as pedras por tom e devolve <path> prontos. paleta: { chave: ['#tom', ...] } */
export function desenhar(pedras, paleta, { semente = 7, atributo } = {}) {
  const rnd = sorteio(semente);
  const grupos = new Map();
  for (const p of pedras) {
    const tons = paleta[p.cor];
    if (!tons) throw new Error(`Cor sem paleta: ${p.cor}`);
    const tom = tons[Math.floor(rnd() * tons.length)];
    const chave = atributo && p[atributo] !== undefined ? `${p[atributo]}|${tom}` : `|${tom}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(caminhoDe(p.anel));
  }
  return [...grupos].map(([k, ds]) => {
    const [at, tom] = k.split('|');
    return `<path${at ? ` data-${atributo}="${at}"` : ''} fill="${tom}" d="${ds.join('')}"/>`;
  }).join('');
}

export const svg = (w, h, miolo, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${extra}>${miolo}</svg>\n`;
