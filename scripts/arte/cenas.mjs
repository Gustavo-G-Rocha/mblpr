// Desenhos do site. Cada cena é uma lista de camadas (de trás para a frente) que o
// motor de mosaico transforma em pedras. Arte autoral: nenhuma foto ou obra de terceiros.
import { transformar } from './mosaico.mjs';

/** Tons de cada "pedra". As quatro primeiras famílias vêm da marca do MBL. */
export const PALETA = {
  basalto: ['#0B2A5C', '#0A2450', '#10336C', '#0D2E63'],
  noite: ['#071A3B', '#091F45', '#0A234D'],
  ciano: ['#22CCDD', '#3AD6E5', '#1DBDCD'],
  calcario: ['#F7F5F0', '#EFECE4', '#E7E3D9', '#F3F0E9'],
  kraft: ['#CC9966', '#D9AC7E', '#BD8A58'],
  // cores locais: o azul da gralha e o vermelho do pinhão e da terra roxa
  azul: ['#1E62C8', '#2A73DA', '#1A56B2', '#2467CD'],
  pinhao: ['#7A2B16', '#8F3A1F', '#A04A2A'],
};

const ret = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
export const elipse = (cx, cy, rx, ry = rx) => {
  const k = 0.5523;
  return `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * k} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry}C${cx + rx * k} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * k} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy}Z`;
};

/* ---------- selos: um por região do estado ---------- */

export const SELO = { w: 300, h: 380 };
const fundo = (cor) => ({ d: ret(0, 0, SELO.w, SELO.h), cor, lado: 21 });
const folha = (x, y, giro, esc = 1) => transformar('M0 0C18 -26 60 -30 92 0C60 30 18 26 0 0Z', { x, y, giro, escala: esc });

export const selos = {
  // 41: estufa do Jardim Botânico
  41: [
    fundo('ciano'),
    { d: 'M0 292H300V380H0Z', cor: 'basalto', lado: 17 },
    // três abóbadas largas, a do meio maior
    { d: 'M12 292V232C12 196 92 196 92 232V292Z', cor: 'calcario', lado: 12 },
    { d: 'M208 292V232C208 196 288 196 288 232V292Z', cor: 'calcario', lado: 12 },
    { d: 'M78 292V206C78 128 222 128 222 206V292Z', cor: 'calcario', lado: 12 },
    // vidros em grade: duas fiadas retas e o arco em gomos
    ...[[19, 14], [38, 14], [57, 14], [74, 12], [214, 12], [231, 14], [250, 14], [267, 14]].map(([x, w]) => ({ d: ret(x, 252, w, 34), cor: 'azul', lado: 10 })),
    { d: 'M20 246C20 212 48 206 49 206V246Z', cor: 'azul', lado: 10 }, { d: 'M55 206C58 206 76 212 78 246H55Z', cor: 'azul', lado: 10 },
    { d: 'M222 246C224 212 244 206 245 206V246Z', cor: 'azul', lado: 10 }, { d: 'M251 206C254 206 280 212 280 246H251Z', cor: 'azul', lado: 10 },
    ...[[87, 18], [111, 18], [135, 30], [171, 18], [195, 18]].map(([x, w]) => ({ d: ret(x, 248, w, 38), cor: 'azul', lado: 11 })),
    ...[[87, 18], [111, 18], [135, 30], [171, 18], [195, 18]].map(([x, w]) => ({ d: ret(x, 212, w, 30), cor: 'azul', lado: 11 })),
    { d: 'M88 206C90 176 106 160 120 154L128 206Z', cor: 'azul', lado: 11 }, { d: 'M126 152C142 146 158 146 174 152L166 206H134Z', cor: 'azul', lado: 11 }, { d: 'M180 154C194 160 210 176 212 206H172Z', cor: 'azul', lado: 11 },
    // jardim em desenho francês
    { d: 'M150 304L196 334L150 364L104 334Z', cor: 'kraft', lado: 12 }, { d: 'M150 320L172 334L150 348L128 334Z', cor: 'pinhao', lado: 10 },
    { d: 'M0 304L74 334L0 364V350L42 334L0 318Z', cor: 'ciano', lado: 11 }, { d: 'M300 304L226 334L300 364V350L258 334L300 318Z', cor: 'ciano', lado: 11 },
  ],
  // 42: Taça de Vila Velha
  42: [
    fundo('calcario'),
    { d: elipse(240, 74, 30), cor: 'kraft', lado: 13 },
    { d: 'M0 318C70 300 220 306 300 322V380H0Z', cor: 'basalto', lado: 17 },
    { d: 'M0 300C30 280 70 286 96 312C60 316 30 318 0 326Z', cor: 'azul', lado: 13 },
    { d: 'M46 112C60 84 92 92 110 78C140 66 178 82 206 76C236 84 250 108 246 136C250 158 226 168 212 184C196 200 200 222 190 240C186 262 206 286 222 326H78C92 300 112 280 108 252C112 228 96 214 86 196C62 186 40 150 46 112Z', cor: 'pinhao', lado: 14 },
    { d: 'M45 130C80 142 110 128 150 140C190 148 220 134 247 128C250 156 228 166 214 182C180 178 130 190 84 194C64 184 46 158 45 130Z', cor: 'kraft', lado: 12 },
    { d: 'M108 236C134 228 166 240 191 234C188 258 196 266 202 282C170 276 134 290 96 284C108 268 112 254 108 236Z', cor: 'kraft', lado: 12 },
  ],
  // 43: ramo de café
  43: [
    fundo('kraft'),
    { d: 'M0 330C80 306 220 312 300 336V380H0Z', cor: 'pinhao', lado: 16 },
    { d: 'M58 344C120 262 176 176 236 52L246 56C190 184 132 274 68 350Z', cor: 'noite', lado: 10 },
    { d: folha(196, 140, -168, 1.12), cor: 'basalto', lado: 13 }, { d: folha(212, 116, -4, 0.92), cor: 'basalto', lado: 13 },
    { d: folha(140, 226, -176, 1.2), cor: 'azul', lado: 13 }, { d: folha(152, 218, 12, 1.3), cor: 'basalto', lado: 13 },
    { d: folha(236, 60, -148, 0.95), cor: 'azul', lado: 13 },
    ...[[174, 176, 15], [196, 186, 14], [168, 202, 14], [116, 258, 15], [138, 268, 14], [112, 284, 14], [218, 92, 12]].map(([x, y, r]) => ({ d: elipse(x, y, r), cor: 'pinhao', lado: 12, minimo: 0.05 })),
  ],
  // 44: Catedral de Maringá
  44: [
    fundo('azul'),
    { d: 'M0 322H300V380H0Z', cor: 'basalto', lado: 17 },
    { d: 'M150 66C158 150 176 250 214 330H86C124 250 142 150 150 66Z', cor: 'calcario', lado: 13 },
    { d: 'M147 24H153V68H147Z', cor: 'calcario', lado: 9 }, { d: 'M138 36H162V42H138Z', cor: 'calcario', lado: 9 },
    { d: 'M102 330L118 276L130 330Z', cor: 'ciano', lado: 10 }, { d: 'M136 330L150 262L164 330Z', cor: 'ciano', lado: 10 }, { d: 'M170 330L182 276L198 330Z', cor: 'ciano', lado: 10 },
    { d: 'M40 346C110 336 190 336 260 346V358C190 348 110 348 40 358Z', cor: 'kraft', lado: 11 },
  ],
  // 45: Cataratas do Iguaçu, em ferradura e dois degraus
  45: [
    fundo('kraft'),
    { d: 'M0 84C52 72 96 96 150 112C204 96 248 72 300 84V380H0Z', cor: 'noite', lado: 15 },
    { d: 'M0 62C54 52 98 78 150 92C202 78 246 52 300 62V86C248 74 204 98 150 114C96 98 52 74 0 86Z', cor: 'ciano', lado: 12 },
    ...[[-4, 22, 88, 196], [28, 30, 84, 214], [70, 20, 94, 204], [100, 32, 104, 236], [142, 18, 114, 244], [170, 30, 104, 236], [210, 20, 92, 204], [240, 34, 84, 214], [284, 22, 88, 196]].map(([x, w, y, b], i) => ({ d: `M${x} ${y}H${x + w}C${x + w + 2} ${(y + b) / 2} ${x + w + 3} ${b - 20} ${x + w + 5} ${b}H${x - 5}C${x - 3} ${b - 20} ${x - 2} ${(y + b) / 2} ${x} ${y}Z`, cor: 'calcario', lado: 11 })),
    ...[[8, 206, 34, 284], [66, 218, 24, 290], [118, 252, 22, 300], [160, 252, 22, 300], [210, 218, 24, 290], [258, 206, 34, 284]].map(([x, y, w, b]) => ({ d: `M${x} ${y}H${x + w}L${x + w + 6} ${b}H${x - 6}Z`, cor: 'ciano', lado: 11 })),
    { d: 'M0 286C26 268 52 282 78 288C102 276 126 296 150 296C174 296 198 276 222 288C248 282 274 268 300 286V322C200 338 100 338 0 322Z', cor: 'calcario', lado: 13 },
    { d: 'M0 316C100 336 200 336 300 316V380H0Z', cor: 'azul', lado: 15 },
    { d: 'M60 346C110 356 190 356 240 346V354C190 364 110 364 60 354Z', cor: 'ciano', lado: 10 },
  ],
  // 46: araucárias
  46: (() => {
    const tufo = (x, y, rx, ry, cor) => ({ d: `M${x - rx} ${y + ry * 0.5}C${x - rx} ${y - ry * 0.6} ${x - rx * 0.5} ${y - ry} ${x} ${y - ry}C${x + rx * 0.5} ${y - ry} ${x + rx} ${y - ry * 0.6} ${x + rx} ${y + ry * 0.5}C${x + rx * 0.5} ${y + ry * 1.05} ${x - rx * 0.5} ${y + ry * 1.05} ${x - rx} ${y + ry * 0.5}Z`, cor, lado: 11 });
    const galho = (x, y, x2, y2, e = 6) => { const s = Math.sign(x2 - x); return { d: `M${x} ${y}C${x + (x2 - x) * 0.55} ${y + 3} ${x2 - s * 4} ${y2 + 36} ${x2 - s * 3} ${y2}L${x2 + s * 3} ${y2}C${x2 + s * 4} ${y2 + 42} ${x + (x2 - x) * 0.55} ${y + 4 + e} ${x} ${y + e + 3}Z`, cor: 'noite', lado: 9 }; };
    return [
      fundo('ciano'),
      { d: 'M0 262C60 232 130 246 180 268C230 246 270 250 300 258V380H0Z', cor: 'kraft', lado: 15 },
      { d: 'M0 316C90 296 210 300 300 318V380H0Z', cor: 'pinhao', lado: 16 },
      // árvore de trás, menor
      { d: 'M236 310L239 176H244L248 310Z', cor: 'noite', lado: 9 },
      galho(239, 236, 206, 200, 5), galho(244, 236, 278, 200, 5),
      tufo(206, 198, 23, 12, 'basalto'), tufo(278, 198, 23, 12, 'basalto'), tufo(220, 178, 24, 12, 'azul'), tufo(264, 178, 24, 12, 'azul'), tufo(242, 164, 28, 14, 'basalto'),
      // árvore da frente
      { d: 'M106 338L111 84H119L125 338Z', cor: 'noite', lado: 10 },
      galho(111, 164, 34, 112, 7), galho(119, 164, 196, 112, 7),
      tufo(34, 110, 34, 17, 'azul'), tufo(196, 110, 34, 17, 'azul'), tufo(68, 82, 38, 18, 'basalto'), tufo(162, 82, 38, 18, 'basalto'), tufo(115, 60, 46, 21, 'azul'),
    ];
  })(),
};
/* ---------- gralha-azul ---------- */

export const passaro = [
  // cauda em três penas
  { d: 'M150 330L186 352L70 470C58 480 40 470 44 452Z', cor: 'azul', lado: 15 },
  { d: 'M166 344L196 356L108 474C98 486 80 482 80 466Z', cor: 'basalto', lado: 14 },
  // corpo
  { d: 'M236 176C318 168 356 232 340 296C326 350 268 378 204 372C164 368 140 352 148 328C162 284 186 204 236 176Z', cor: 'azul', lado: 17 },
  // peito mais claro
  { d: 'M318 236C346 262 346 312 312 342C290 360 262 370 236 372C280 340 306 296 318 236Z', cor: 'ciano', lado: 14 },
  // asa: três faixas
  { d: 'M226 206C274 204 290 238 276 276C254 330 186 380 104 412C108 352 158 236 226 206Z', cor: 'basalto', lado: 13 },
  { d: 'M226 206C270 204 284 232 272 262C246 306 188 344 126 366C142 306 176 230 226 206Z', cor: 'ciano', lado: 13 },
  { d: 'M226 206C264 206 274 228 262 250C240 282 196 308 148 322C166 274 190 224 226 206Z', cor: 'azul', lado: 13 },
  // cabeça, garganta e peito pretos
  { d: 'M222 168C206 112 236 62 296 58C348 56 378 88 378 126C378 152 362 168 348 182C354 214 344 250 318 268C284 252 240 224 222 168Z', cor: 'noite', lado: 14 },
  // topete: penas curtas para a frente
  { d: 'M306 66C312 48 318 38 334 30C332 40 332 46 334 52C340 40 348 34 362 32C358 42 356 50 357 58C364 50 372 48 384 50C376 60 372 72 372 92C360 76 336 64 306 66Z', cor: 'noite', lado: 12 },
  // bico forte
  { d: 'M370 100C404 100 436 114 456 136C430 150 394 158 364 156C372 140 374 118 370 100Z', cor: 'basalto', lado: 12 },
  // olho
  { d: elipse(330, 112, 15), cor: 'calcario', lado: 11, minimo: 0.02 },
  { d: elipse(333, 112, 6.5), cor: 'noite', lado: 14, minimo: 0.01, folga: 0.3 },
];
export const pernas = [
  { d: 'M236 368L246 368L250 408L240 408Z', cor: 'noite', lado: 10 },
  { d: 'M268 362L278 360L284 408L274 408Z', cor: 'noite', lado: 10 },
];
export const galho = [{ d: 'M96 418C200 398 330 400 452 416L452 434C330 420 200 418 96 436Z', cor: 'pinhao', lado: 13 }];

/** Envelope preso no bico. */
export const carta = [
  { d: 'M402 146L540 122L554 208L416 232Z', cor: 'calcario', lado: 13 },
  { d: 'M402 146L540 122L486 186Z', cor: 'ciano', lado: 12 },
  { d: elipse(484, 184, 13), cor: 'pinhao', lado: 11, minimo: 0.03 },
];
export const pinhaoNoBico = [
  { d: 'M430 128C452 132 470 150 474 184C452 182 432 168 424 150C420 140 422 128 430 128Z', cor: 'pinhao', lado: 11 },
  { d: 'M424 126C434 120 446 126 450 138C440 142 428 140 424 126Z', cor: 'kraft', lado: 9 },
];

/* ---------- araucária em cinco etapas (página Apoie) ---------- */

const tufo = (x, y, rx, ry, nivel) => ({ d: `M${x - rx} ${y + ry * 0.5}C${x - rx} ${y - ry * 0.6} ${x - rx * 0.5} ${y - ry} ${x} ${y - ry}C${x + rx * 0.5} ${y - ry} ${x + rx} ${y - ry * 0.6} ${x + rx} ${y + ry * 0.5}C${x + rx * 0.5} ${y + ry * 1.05} ${x - rx * 0.5} ${y + ry * 1.05} ${x - rx} ${y + ry * 0.5}Z`, cor: nivel % 2 ? 'azul' : 'basalto', lado: 14, nivel });
const galhoA = (x, y, x2, y2, nivel, esp = 9) => { const s = Math.sign(x2 - x); return { d: `M${x} ${y}C${x + (x2 - x) * 0.55} ${y + 4} ${x2 - s * 6} ${y2 + 60} ${x2 - s * 5} ${y2}L${x2 + s * 5} ${y2}C${x2 + s * 6} ${y2 + 70} ${x + (x2 - x) * 0.55} ${y + 6 + esp} ${x} ${y + esp + 4}Z`, cor: 'pinhao', lado: 11, nivel }; };
export const araucaria = [
  { d: 'M20 508C120 494 360 494 460 508L460 530L20 530Z', cor: 'pinhao', lado: 14, nivel: 0 },
  { d: 'M228 512L234 70L246 70L252 512Z', cor: 'pinhao', lado: 11, nivel: 0 },
  galhoA(236, 214, 146, 130, 3), galhoA(244, 214, 334, 130, 3),
  galhoA(236, 268, 66, 176, 2), galhoA(244, 268, 414, 176, 2),
  galhoA(236, 330, 120, 262, 1), galhoA(244, 330, 360, 262, 1),
  tufo(120, 256, 50, 26, 1), tufo(360, 256, 50, 26, 1),
  tufo(66, 172, 52, 28, 2), tufo(414, 172, 52, 28, 2),
  tufo(150, 128, 54, 28, 3), tufo(330, 128, 54, 28, 3),
  tufo(94, 100, 46, 24, 4), tufo(386, 100, 46, 24, 4),
  tufo(190, 74, 56, 28, 5), tufo(290, 74, 56, 28, 5), tufo(240, 44, 52, 26, 5),
];

/* ---------- pinhão: lacre do envelope e ornamento ---------- */

const pinhaoForma = 'M0 -112C20 -100 34 -62 30 -28C27 -8 14 2 0 4C-14 2 -27 -8 -30 -28C-34 -62 -20 -100 0 -112Z';
export const rosacea = [
  { d: elipse(150, 150, 146), cor: 'calcario', lado: 17 },
  // primeiro as diagonais, depois a cruz: a sobreposição fica simétrica
  ...[1, 3, 5, 7, 0, 2, 4, 6].map((i) => ({ d: transformar(pinhaoForma, { x: 150, y: 150, giro: i * 45, escala: i % 2 ? 1.05 : 1.16 }), cor: i % 2 ? 'azul' : 'basalto', lado: 13 })),
  { d: elipse(150, 150, 24), cor: 'pinhao', lado: 12 },
];

/* ---------- friso: meias rosáceas de pinhão alternadas, como nas calçadas paranistas ---------- */

export const FRISO = { w: 336, h: 112 };
/** Pinhão com a ponta para dentro e a cabeça redonda para fora, como na pinha aberta. */
const petala = 'M0 -20C-7 -34 -19 -52 -19 -74C-19 -90 -10 -98 0 -98C10 -98 19 -90 19 -74C19 -52 7 -34 0 -20Z';
const meiaPinha = (x, y, vira) => [
  ...[-72, -36, 0, 36, 72].map((g) => ({ d: transformar(petala, { x, y, giro: g + (vira ? 180 : 0), escala: 0.84 }), cor: 'calcario', lado: 13, irregular: 0.45, minimo: 0.05 })),
  { d: elipse(x, y - (vira ? -4 : 4), 9), cor: 'ciano', lado: 9 },
];
const fiada = (y) => ({ d: ret(0, y, FRISO.w, 9), cor: 'calcario', lado: 11.2, irregular: 0.25 });
export const friso = [
  fiada(1), fiada(FRISO.h - 10),
  ...meiaPinha(FRISO.w * 0.25, FRISO.h - 15, false),
  ...meiaPinha(FRISO.w * 0.75, 15, true),
];

/** Araucária em pedra clara, para o fundo de terra roxa, com um montinho de pedra no pé. */
export const araucariaClara = [
  ...araucaria.slice(1).map((c) => ({ ...c, cor: c.cor === 'pinhao' ? 'kraft' : 'calcario' })),
  { d: 'M150 520C176 492 214 500 240 496C268 500 306 492 330 520Z', cor: 'kraft', lado: 13, nivel: 0 },
];

/* ---------- pedra solta (404) ---------- */

export const respingos = [
  [208, 118, 9, -30], [246, 78, 12, -12], [292, 60, 9, 6], [334, 84, 11, 24], [368, 124, 8, 40], [270, 112, 7, -6], [314, 116, 7, 14],
].map(([x, y, e, g]) => ({ d: transformar('M0 -14C6 -4 9 2 9 7A9 9 0 0 1 0 0Z'.replace(/A[^Z]*Z/, 'C9 13 5 16 0 16C-5 16 -9 13 -9 7C-9 2 -6 -4 0 -14Z'), { x, y, giro: g, escala: e / 7 }), cor: 'ciano', lado: 9, minimo: 0.05 }));
