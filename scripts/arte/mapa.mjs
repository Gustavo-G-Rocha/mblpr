// Converte a malha municipal (IBGE, simplificada) em "pedras": contorno mais reto,
// rejunte entre vizinhas, centro para rótulo e caminho em coordenadas relativas.
import { readFileSync, writeFileSync } from 'node:fs';
import { area, centro, recuar, caminhoDe } from './mosaico.mjs';

const pontos = (p) => p.replace(/[MZ]/g, '').split('L').map((t) => t.trim().split(/[ ,]+/).map(Number));

/** Douglas-Peucker em anel fechado. */
function simplificar(anel, tol) {
  const dist = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const dp = (pts) => {
    if (pts.length < 3) return pts;
    let m = 0, k = 0;
    for (let i = 1; i < pts.length - 1; i++) { const d = dist(pts[i], pts[0], pts.at(-1)); if (d > m) { m = d; k = i; } }
    return m <= tol ? [pts[0], pts.at(-1)] : [...dp(pts.slice(0, k + 1)).slice(0, -1), ...dp(pts.slice(k))];
  };
  // parte o anel nos dois pontos mais distantes para não colapsar
  let far = 0, md = 0;
  anel.forEach((p, i) => { const d = Math.hypot(p[0] - anel[0][0], p[1] - anel[0][1]); if (d > md) { md = d; far = i; } });
  const r = [...dp(anel.slice(0, far + 1)).slice(0, -1), ...dp([...anel.slice(far), anel[0]]).slice(0, -1)];
  return r.length >= 3 ? r : anel;
}

/** Cidades em que a região conhecida não é a do DDD: nove do Oeste com DDD 44 e três dos Campos Gerais com DDD 43. */
const FORA_DO_DDD = {
  4102000: 45, 4108205: 45, 4108809: 45, 4110656: 45, 4112751: 45, 4115358: 45, 4117909: 45, 4127403: 45, 4127957: 45,
  4101606: 42, 4112009: 42, 4126306: 42,
};

export function montarMapa(entrada, { tol = 1.7, folga = 1.15 } = {}) {
  const bruto = JSON.parse(readFileSync(entrada, 'utf8'));
  const cidades = bruto.muns.map((m) => {
    const cru = pontos(m.p);
    let anel = simplificar(cru, tol);
    if (Math.abs(area(anel)) < Math.abs(area(cru)) * 0.6) anel = cru; // cidade pequena: mantém a forma
    const pedra = recuar(anel, folga) ?? recuar(anel, folga / 2) ?? anel;
    const [x, y] = centro(cru).map(Math.round);
    return { c: m.c, n: m.n, r: FORA_DO_DDD[m.c] ?? Number(m.d), x, y, d: caminhoDe(pedra) };
  }).sort((a, b) => a.n.localeCompare(b.n, 'pt-BR'));
  return { w: bruto.w, h: bruto.h, contorno: caminhoDe(simplificar(pontos(bruto.outline), 1.2)), cidades };
}

if (process.argv[1]?.endsWith('mapa.mjs')) {
  const [, , entrada, saida] = process.argv;
  const m = montarMapa(entrada);
  writeFileSync(saida, JSON.stringify(m));
  console.log(m.cidades.length, 'cidades;', JSON.stringify(m).length, 'bytes; caminhos', m.cidades.reduce((s, c) => s + c.d.length, 0));
}
