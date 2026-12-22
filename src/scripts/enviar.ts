/**
 * Grava um cadastro na planilha do núcleo (integracoes/google-apps-script.gs).
 * Devolve false em qualquer falha, para a pessoa poder mandar a mesma coisa por mensagem.
 */
export async function enviar(url: string, dados: Record<string, string>): Promise<boolean> {
  try {
    // corpo em texto simples: o Apps Script não responde à pré-verificação de CORS
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(dados), signal: AbortSignal.timeout(15000) });
    return r.ok && (await r.json()).ok === true;
  } catch {
    return false;
  }
}

/** Sem planilha, abre a mensagem pronta. Com planilha, grava, avisa e só cai na mensagem se a gravação falhar. */
export async function concluir(form: HTMLFormElement, tipo: string, dados: Record<string, string>, mensagem: string) {
  const { abrirConversa } = await import('./conversa');
  const url = form.dataset.planilha, aviso = form.querySelector<HTMLElement>('[data-aviso]')!;
  if (!url) return abrirConversa(mensagem);
  const botao = form.querySelector<HTMLButtonElement>('button:not([type="button"])')!, rotulo = botao.textContent;
  if (botao.hasAttribute('aria-disabled')) return;
  botao.setAttribute('aria-disabled', 'true'); // e não disabled, que tiraria o foco de quem usa teclado
  botao.textContent = 'Enviando';
  const ok = await enviar(url, { tipo, ...dados });
  botao.removeAttribute('aria-disabled');
  botao.textContent = rotulo;
  aviso.textContent = ok ? 'Recebido. O núcleo vai falar com você pelo contato que deixou.' : 'Não deu para confirmar o cadastro. Mande a mensagem direto para o núcleo.';
  if (ok) form.reset();
  else abrirConversa(mensagem);
}
