import { sanear, type Catalogo } from '../lib/catalogo';
import { u } from '../lib/url';

const CHAVE = 'mblpr:rascunho';
/** Mudanças de /admin/ ainda não publicadas. `base` é a versão publicada de onde elas partiram. */
export interface Rascunho { base: string; catalogo: Catalogo }

export function lerRascunho(): Rascunho | null {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE) ?? 'null'), catalogo = sanear(r?.catalogo);
    return catalogo && typeof r.base === 'string' ? { base: r.base, catalogo } : null;
  } catch {
    return null;
  }
}
/** False quando o aparelho não deixa guardar, por exemplo por falta de espaço. */
export function guardarRascunho(r: Rascunho | null) {
  try {
    if (r) localStorage.setItem(CHAVE, JSON.stringify(r));
    else localStorage.removeItem(CHAVE);
    return true;
  } catch {
    return false;
  }
}

/** O catálogo no ar agora, que pode ser mais novo que o da página. Null sem rede. */
export async function baixarCatalogo(): Promise<Catalogo | null> {
  try {
    const r = await fetch(u('/loja/catalogo.json'), { cache: 'no-cache' });
    return r.ok ? sanear(await r.json()) : null;
  } catch {
    return null;
  }
}
