// A cidade escolhida fica só no aparelho (localStorage) e vale para todas as páginas.
import endereco from '../data/cidades.json?url';

export interface Cidade { c: number; n: string; r: number }
export interface CidadeNoMapa extends Cidade { x: number; y: number }

const CHAVE = 'mblpr:cidade';
const EVENTO = 'mblpr:cidade';
let reserva: Cidade | null = null; // a escolha desta página, quando o aparelho não deixa guardar

export function lerCidade(): Cidade | null {
  if (reserva) return reserva;
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    return d && Number.isInteger(d.c) && Number.isInteger(d.r) && typeof d.n === 'string' && d.n.length < 60 ? { c: d.c, n: d.n, r: d.r } : null;
  } catch {
    return null;
  }
}

export function guardarCidade(cidade: Cidade | null) {
  reserva = null;
  try {
    if (cidade) localStorage.setItem(CHAVE, JSON.stringify({ c: cidade.c, n: cidade.n, r: cidade.r }));
    else localStorage.removeItem(CHAVE);
  } catch {
    reserva = cidade;
  }
  document.dispatchEvent(new CustomEvent(EVENTO, { detail: cidade }));
}

/** Chama a função agora e sempre que a cidade mudar, inclusive ao voltar pelo histórico. */
export function aoMudarCidade(fn: (cidade: Cidade | null) => void) {
  fn(lerCidade());
  document.addEventListener(EVENTO, (e) => fn((e as CustomEvent<Cidade | null>).detail));
  addEventListener('pageshow', (e) => { if (e.persisted) fn(lerCidade()); });
}

/** Só quando a pessoa escolhe uma cidade agora, não ao abrir a página. */
export const aoEscolherCidade = (fn: (cidade: Cidade) => void) =>
  document.addEventListener(EVENTO, (e) => { const { detail } = e as CustomEvent<Cidade | null>; if (detail) fn(detail); });

async function baixar(): Promise<CidadeNoMapa[]> {
  const r = await fetch(endereco);
  if (!r.ok) throw new Error(`Lista de cidades: HTTP ${r.status}`);
  return ((await r.json()) as [number, string, number, number, number][]).map(([c, n, r, x, y]) => ({ c, n, r, x, y }));
}

let lista: Promise<CidadeNoMapa[]> | undefined;
/** As 399 cidades, baixadas uma vez. Se a rede falhar, a próxima chamada tenta de novo. */
export const carregarCidades = () => (lista ??= baixar().catch((erro) => { lista = undefined; throw erro; }));
