// Folhas que sobem de baixo (<dialog>): abrir por botão e fechar tocando fora.
let apertou: EventTarget | null = null; // selecionar um texto e soltar o mouse fora da folha não é tocar fora
let digitando = false; // com o teclado do celular aberto, tocar fora só baixa o teclado
document.addEventListener('pointerdown', (e) => {
  apertou = e.target;
  digitando = e.pointerType !== 'mouse' && Boolean(document.activeElement?.matches('textarea'));
});
document.addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement;
  const abre = alvo.closest<HTMLElement>('[data-abre]');
  if (abre) return document.querySelector<HTMLDialogElement>(abre.dataset.abre!)?.showModal();
  if (alvo.closest('[data-fecha]')) return alvo.closest('dialog')?.close();
  if (alvo instanceof HTMLDialogElement && apertou === alvo) {
    const { left, right, top, bottom } = alvo.getBoundingClientRect();
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) return;
    if (digitando) (document.activeElement as HTMLElement | null)?.blur();
    else alvo.close();
  }
});
// quem volta pelo histórico recebe a página como deixou: o menu que levou a pessoa embora não pode estar aberto
addEventListener('pagehide', () => document.querySelector<HTMLDialogElement>('#mais')?.close());
