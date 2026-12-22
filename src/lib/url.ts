const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Caminho interno com o prefixo de publicação ("/loja/" vira "/mblpr/loja/"). */
export const u = (caminho = '/') => `${base}${caminho.startsWith('/') ? caminho : `/${caminho}`}`;

/** Link para sites do ecossistema com a origem marcada, para o nacional saber que veio do Paraná. */
export function externo(url: string, campanha: string) {
  const alvo = new URL(url);
  alvo.searchParams.set('utm_source', 'mblpr');
  alvo.searchParams.set('utm_medium', 'site');
  alvo.searchParams.set('utm_campaign', campanha);
  return alvo.toString();
}
