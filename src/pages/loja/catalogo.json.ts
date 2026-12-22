import { catalogo } from '../../data/loja';
/** /loja/catalogo.json: o que /admin/ troca ao publicar. Mesmo formato de src/data/loja.json. */
export const GET = () => new Response(`${JSON.stringify(catalogo, null, 1)}\n`, { headers: { 'content-type': 'application/json' } });
