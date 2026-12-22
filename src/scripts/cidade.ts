// A cidade escolhida fica só no aparelho (localStorage) e vale para todas as páginas.
export interface Cidade { c: number; n: string; r: number }
export interface CidadeNoMapa extends Cidade { x: number; y: number }

const CHAVE = 'mblpr:cidade';
const EVENTO = 'mblpr:cidade';

export function lerCidade(): Cidade | null {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    return d && Number.isInteger(d.c) && Number.isInteger(d.r) && typeof d.n === 'string' && d.n.length < 60 ? { c: d.c, n: d.n, r: d.r } : null;
  } catch {
    return null;
  }
}

export function guardarCidade(cidade: Cidade | null) {
  try {
    if (cidade) localStorage.setItem(CHAVE, JSON.stringify({ c: cidade.c, n: cidade.n, r: cidade.r }));
    else localStorage.removeItem(CHAVE);
  } catch { /* sem armazenamento (aba anônima antiga): vale só nesta página */ }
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

let lista: Promise<CidadeNoMapa[]> | undefined;
/** Baixada só quando a pessoa vai usar o campo ou o mapa. */
export const carregarCidades = () =>
  (lista ??= import('../data/cidades.json').then((m) =>
    (m.default as unknown as [number, string, number, number, number][]).map(([c, n, r, x, y]) => ({ c, n, r, x, y }))));
