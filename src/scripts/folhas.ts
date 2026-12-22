// Folhas que sobem de baixo (<dialog>): abrir por botão e fechar tocando fora.
document.addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement;
  const abre = alvo.closest<HTMLElement>('[data-abre]');
  if (abre) return document.querySelector<HTMLDialogElement>(abre.dataset.abre!)?.showModal();
  if (alvo.closest('[data-fecha]')) return alvo.closest('dialog')?.close();
  if (alvo instanceof HTMLDialogElement) {
    const { left, right, top, bottom } = alvo.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) alvo.close();
  }
});
