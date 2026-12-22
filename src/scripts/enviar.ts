/** `link` só vem no cadastro para um grupo, quando a região já tem convite. */
export interface Resposta { ok: true; link?: string }

/**
 * Grava um cadastro na planilha do núcleo (integracoes/google-apps-script.gs).
 * Devolve null em qualquer falha, para a pessoa poder mandar a mesma coisa por mensagem.
 */
export async function enviar(url: string, dados: Record<string, string>): Promise<Resposta | null> {
  try {
    // corpo em texto simples: o Apps Script não responde à pré-verificação de CORS
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(dados), signal: AbortSignal.timeout(15000) });
    const resposta = r.ok ? await r.json() : null;
    return resposta?.ok === true ? resposta : null;
  } catch {
    return null;
  }
}

/** Sem planilha, abre a mensagem pronta. Com planilha, grava, avisa e só cai na mensagem se a gravação falhar. */
export async function concluir(form: HTMLFormElement, tipo: string, dados: Record<string, string>, mensagem: string): Promise<Resposta | null> {
  const { abrirConversa } = await import('./conversa');
  const url = form.dataset.planilha, aviso = form.querySelector<HTMLElement>('[data-aviso]')!;
  if (!url) { abrirConversa(mensagem); return null; }
  const botao = form.querySelector<HTMLButtonElement>('button:not([type="button"])')!, rotulo = botao.textContent;
  if (botao.hasAttribute('aria-disabled')) return null;
  botao.setAttribute('aria-disabled', 'true'); // e não disabled, que tiraria o foco de quem usa teclado
  botao.textContent = 'Enviando';
  const resposta = await enviar(url, { tipo, ...dados });
  botao.removeAttribute('aria-disabled');
  botao.textContent = rotulo;
  aviso.textContent = resposta ? 'Recebido. O núcleo vai falar com você pelo contato que deixou.' : 'Não deu para confirmar o cadastro. Mande a mensagem direto para o núcleo.';
  if (resposta) form.reset();
  else abrirConversa(mensagem);
  return resposta;
}
