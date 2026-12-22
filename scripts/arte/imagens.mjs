// Ícones e imagem de compartilhamento. Rode com: npm run imagens (precisa do Google Chrome para a capa).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { calcar, caminhoDe, centro, poligono } from './mosaico.mjs';

const mapa = JSON.parse(readFileSync('src/data/mapa.json', 'utf8'));
mkdirSync('public/icones', { recursive: true });
mkdirSync('public/marca', { recursive: true });

/* ---------- ícone: o estado em pedra clara, com uma pedra acesa ---------- */

// pedras grandes, para o desenho sobreviver aos 32 px da aba do navegador
const pedras = calcar(poligono(mapa.contorno), { lado: 215, folga: 13, irregular: 0.5, semente: 12, minimo: 0.12 }).map((p) => p.anel);
const perto = (anel) => { const [x, y] = centro(anel); return Math.hypot(x - 470, y - 370); };
const acesaNoIcone = pedras.reduce((a, b) => (perto(b) < perto(a) ? b : a));
/** margem = respiro em volta do mapa, em fração do lado */
const icone = ({ raio = 0, margem = 0.11 } = {}) => {
  const lado = 512, e = (lado * (1 - 2 * margem)) / mapa.w, x = lado * margem, y = (lado - mapa.h * e) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}"><rect width="${lado}" height="${lado}" rx="${raio}" fill="#0b2a5c"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${e.toFixed(4)})"><path fill="#f7f5f0" d="${pedras.filter((p) => p !== acesaNoIcone).map(caminhoDe).join('')}"/><path fill="#22ccdd" d="${caminhoDe(acesaNoIcone)}"/></g></svg>\n`;
};
writeFileSync('public/icones/icone.svg', icone({ raio: 96, margem: 0.08 }));
const png = (nome, lado, opcoes) => sharp(Buffer.from(icone(opcoes))).resize(lado, lado).png({ compressionLevel: 9 }).toFile(`public/icones/${nome}.png`);
await Promise.all([
  png('icone-32', 32, { raio: 80, margem: 0.05 }),
  png('icone-180', 180),
  png('icone-192', 192, { raio: 96 }),
  png('icone-512', 512, { raio: 96 }),
  png('icone-mascara', 512, { margem: 0.2 }), // o Android recorta em círculo
]);

/* ---------- capa que aparece quando o link é colado no WhatsApp ou no Instagram ---------- */

const b64 = (arquivo, tipo) => `data:${tipo};base64,${readFileSync(arquivo).toString('base64')}`;
const tons = ['#f7f5f0', '#f7f5f0', '#ebe7de', '#fffdf8', '#f7f5f0', '#ded8ca'];
const acesa = mapa.cidades.find((c) => c.n === 'Cascavel');
const pagina = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:T;src:url(${b64('src/fontes/special-gothic-expanded-one.woff2', 'font/woff2')})}
@font-face{font-family:F;font-weight:300 900;src:url(${b64('src/fontes/figtree.woff2', 'font/woff2')})}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:#0b2a5c url(${b64('src/arte/chao.svg', 'image/svg+xml')}) 0 0/420px;color:#f7f5f0}
.logo{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:16px;font:400 34px/1 T}
.logo img{width:150px}
h1{position:absolute;left:62px;top:196px;font:400 76px/.98 T;letter-spacing:-.02em}
p{position:absolute;left:64px;top:378px;font:600 31px/1.35 F;width:430px}
svg{position:absolute;right:-34px;top:70px;width:634px;overflow:visible}
.friso{position:absolute;left:0;right:0;bottom:0;height:84px;background:url(${b64('src/arte/friso.svg', 'image/svg+xml')}) 50% 0/252px 84px}
</style><div class="logo"><img src="${b64('src/marca/mbl-claro.webp', 'image/webp')}">Paraná</div>
<h1>Paranaense<br>de onde?</h1><p>Ache a sua cidade e participe do MBL Paraná.</p>
<svg viewBox="0 0 ${mapa.w} ${mapa.h}"><defs><radialGradient id="l"><stop offset="0" stop-color="#22ccdd" stop-opacity=".9"/><stop offset=".45" stop-color="#22ccdd" stop-opacity=".4"/><stop offset="1" stop-color="#22ccdd" stop-opacity="0"/></radialGradient></defs>
${mapa.cidades.map((c, i) => `<path fill="${tons[(i * 7) % 6]}" d="${c.d}"/>`).join('')}<circle cx="${acesa.x}" cy="${acesa.y}" r="105" fill="url(#l)"/><path fill="#22ccdd" stroke="#071c40" stroke-width="3" d="${acesa.d}"/></svg><div class="friso"></div>`;
const navegador = await chromium.launch({ channel: 'chrome' });
const aba = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await aba.setContent(pagina);
await aba.evaluate(() => document.fonts.ready);
const captura = await aba.screenshot();
await navegador.close();
// paleta reduzida: o WhatsApp ignora prévia pesada
await sharp(captura).png({ palette: true, quality: 90, colours: 128, effort: 8 }).toFile('public/marca/compartilhar.png');
console.log('Ícones e capa gravados em public/icones e public/marca.');
