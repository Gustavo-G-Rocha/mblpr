// O catálogo que vai dentro da página. Quem edita é /admin/; a página confere se há versão mais nova quando abre.
import dados from './loja.json';
import type { Catalogo } from '../lib/catalogo';
export const catalogo = dados as Catalogo;
export const LOJA = 'https://loja.mbl.org.br/';
