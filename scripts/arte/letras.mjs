// Contornos de "PARANÁ" na Special Gothic Expanded One (SIL OFL), para o letreiro de pedra do rodapé.
// Gerado uma vez com HarfBuzz; unidades da fonte, com o eixo y para cima.
import { aneis, area } from './mosaico.mjs';

const LARGURA = 5048;
const LETRAS = [
  [0, 'M58,0L58,710L476,710Q619,710 697.5,648.5Q776,587 776,465Q776,347 697.5,286Q619,225 476,225L258,225L258,0L58,0ZM466,562L258,562L258,368L466,368Q525,368 552,390.5Q579,413 579,456L579,468Q579,516 552,539Q525,562 466,562Z'],
  [697, 'M-2,0L344,710L556,710L902,0L689,0L611,168L276,168L199,0L-2,0ZM340,304L549,304L445,528L340,304Z'],
  [1597, 'M58,0L58,710L496,710Q638,710 709.5,649.5Q781,589 781,474Q781,391 741.5,336Q702,281 627,254L788,0L560,0L422,228L258,228L258,0L58,0ZM478,562L258,562L258,371L478,371Q581,371 581,462L581,472Q581,562 478,562Z'],
  [2400, 'M-2,0L344,710L556,710L902,0L689,0L611,168L276,168L199,0L-2,0ZM340,304L549,304L445,528L340,304Z'],
  [3300, 'M58,0L58,710L263,710L603,312L604,312L604,710L790,710L790,0L637,0L245,458L244,458L244,0L58,0Z'],
  [4148, 'M-2,0L344,710L556,710L902,0L689,0L611,168L276,168L199,0L-2,0ZM340,304L549,304L445,528L340,304ZM503,760L379,782L503,956L645,910L503,760Z'],
];

/** Camadas do letreiro com a largura pedida. Miolo de letra (P, A, R) vira furo. */
export function letreiro(largura, { cor = 'calcario', lado = 15 } = {}) {
  const e = largura / LARGURA, topo = 930 * e;
  const camadas = LETRAS.map(([x0, d]) => {
    const lista = aneis(d).map((a) => a.map(([x, y]) => [(x + x0) * e, topo - y * e]));
    const sinal = Math.sign(area(lista.reduce((m, a) => (Math.abs(area(a)) > Math.abs(area(m)) ? a : m))));
    const caminho = (as) => as.map((a) => 'M' + a.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z').join('');
    const furos = lista.filter((a) => Math.sign(area(a)) !== sinal);
    return { d: caminho(lista.filter((a) => Math.sign(area(a)) === sinal)), menos: furos.map((f) => caminho([f])), cor, lado, minimo: 0.05 };
  });
  return { w: largura, h: Math.ceil(topo + 4), camadas };
}
