// Imagem de story (1080x1920) com a cidade acesa. É desenhada no aparelho da pessoa, sem passar por servidor.
import chao from '../arte/chao.svg?url';
import friso from '../arte/friso.svg?url';
import logo from '../marca/mbl-claro.webp?url';
import { contato } from '../config/site';
import { carregarCidades, type Cidade } from './cidade';

const L = 1080, A = 1920, MARGEM = 84;
const TONS = ['#f7f5f0', '#f7f5f0', '#ebe7de', '#fffdf8', '#f7f5f0', '#ded8ca'];

const imagem = (src: string) => new Promise<HTMLImageElement>((ok, falha) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => falha(new Error(`Imagem não carregou: ${src}`));
  i.src = src;
});

/** Maior corpo em que o texto cabe na largura, quebrando só entre palavras. */
function encaixar(ctx: CanvasRenderingContext2D, linhasFixas: string[], livre: string, largura: number) {
  for (let corpo = 150; ; corpo -= 4) {
    ctx.font = `400 ${corpo}px 'Special Gothic Expanded One'`;
    const linhas = [...linhasFixas];
    let atual = '';
    for (const palavra of livre.split(' ')) { // espaço comum quebra; o inseparável, não
      const junto = atual ? `${atual} ${palavra}` : palavra;
      if (atual && ctx.measureText(junto).width > largura) { linhas.push(atual); atual = palavra; } else atual = junto;
    }
    linhas.push(atual);
    if (corpo <= 60 || (linhas.length * corpo <= 415 && linhas.every((l) => ctx.measureText(l).width <= largura))) return { corpo, linhas };
  }
}

export async function desenharHistoria(cidade: Cidade, mapa: SVGSVGElement): Promise<Blob> {
  const [chaoImg, frisoImg, logoImg, cidades] = await Promise.all([
    imagem(chao), imagem(friso), imagem(logo), carregarCidades(),
    document.fonts.load("400 100px 'Special Gothic Expanded One'"), document.fonts.load("700 40px 'Figtree'"),
  ]);
  const tela = document.createElement('canvas');
  tela.width = L;
  tela.height = A;
  const ctx = tela.getContext('2d')!;

  // chão de petit-pavé, com um escurecido leve para o texto respirar
  const lado = 540;
  for (let y = 0; y < A; y += lado) for (let x = 0; x < L; x += lado) ctx.drawImage(chaoImg, x, y, lado, lado);
  ctx.fillStyle = 'rgb(11 42 92 / 0.42)';
  ctx.fillRect(0, 0, L, A);

  // o Instagram cobre o topo e a base: o conteúdo fica entre 250 e 1580
  ctx.drawImage(logoImg, MARGEM, 262, 190, 190 * (logoImg.height / logoImg.width));
  ctx.fillStyle = '#f7f5f0';
  ctx.textBaseline = 'alphabetic';
  ctx.font = "400 46px 'Special Gothic Expanded One'";
  ctx.fillText('Paraná', MARGEM + 214, 316);

  const { corpo, linhas } = encaixar(ctx, ['Paranaense'], `de\u00a0${cidade.n.replace(/ (d[aeo]s?) /g, ' $1\u00a0')}.`, L - 2 * MARGEM);
  linhas.forEach((linha, i) => ctx.fillText(linha, MARGEM - corpo * 0.03, 372 + corpo * (i + 1) * 0.99));
  const fim = 372 + corpo * linhas.length * 0.99;

  const { width: mw, height: mh } = mapa.viewBox.baseVal, escala = 1000 / mw;
  const topo = Math.min(1500 - mh * escala, fim + 60);
  ctx.save();
  ctx.translate(40, topo);
  ctx.scale(escala, escala);
  let acesa: Path2D | undefined;
  [...mapa.querySelectorAll<SVGPathElement>('[data-c]')].forEach((p, i) => {
    const forma = new Path2D(p.getAttribute('d')!);
    if (Number(p.dataset.c) === cidade.c) acesa = forma;
    ctx.fillStyle = TONS[(i * 7) % TONS.length];
    ctx.fill(forma);
  });
  const centro = cidades.find((c) => c.c === cidade.c);
  if (acesa && centro) {
    const luz = ctx.createRadialGradient(centro.x, centro.y, 0, centro.x, centro.y, 95);
    luz.addColorStop(0, 'rgb(34 204 221 / 0.9)');
    luz.addColorStop(0.45, 'rgb(34 204 221 / 0.4)');
    luz.addColorStop(1, 'rgb(34 204 221 / 0)');
    ctx.fillStyle = luz;
    ctx.fillRect(centro.x - 95, centro.y - 95, 190, 190);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#071c40';
    ctx.stroke(acesa);
    ctx.fillStyle = '#22ccdd';
    ctx.fill(acesa);
  }
  ctx.restore();

  ctx.fillStyle = '#f7f5f0';
  ctx.font = "700 44px 'Figtree'";
  ctx.fillText('E você, é de onde?', MARGEM, topo + mh * escala + 78);
  ctx.textAlign = 'right';
  ctx.fillText(`@${contato.instagram}`, L - MARGEM, topo + mh * escala + 78); // na imagem, e não só no texto, que o Instagram descarta
  ctx.textAlign = 'left';
  const h = 150, w = h * 3;
  for (let x = -w * 0.3; x < L; x += w) ctx.drawImage(frisoImg, x, 1650, w, h);

  // toBlob espera o navegador ficar ocioso e pode levar segundos num celular ocupado
  const dados = atob(tela.toDataURL('image/jpeg', 0.92).split(',')[1]);
  return new Blob([Uint8Array.from(dados, (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
}
