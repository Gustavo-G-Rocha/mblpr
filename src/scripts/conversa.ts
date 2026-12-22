import { copiar } from './copiar';

const folha = document.querySelector<HTMLDialogElement>('#conversa')!;
const texto = folha.querySelector('textarea')!;
const estado = folha.querySelector('[data-estado]')!;
const acao = folha.querySelector<HTMLAnchorElement>('[data-acao]')!;
const padrao = estado.innerHTML;

const ligar = () => {
  if (acao.dataset.acao === 'whatsapp') acao.href = `https://wa.me/${acao.dataset.numero}?text=${encodeURIComponent(texto.value)}`;
};

/** Mostra a mensagem pronta para a pessoa conferir, mudar e enviar ao núcleo. */
export function abrirConversa(mensagem: string) {
  texto.value = mensagem;
  estado.innerHTML = padrao;
  ligar();
  folha.showModal();
}

texto.addEventListener('input', ligar);
acao.addEventListener('click', async () => {
  if (acao.dataset.acao === 'whatsapp') return;
  const ok = await copiar(texto.value, texto);
  estado.textContent = ok
    ? `Mensagem copiada. Agora cole na conversa com @${acao.dataset.conta}.`
    : 'Não deu para copiar sozinho. Segure o dedo no texto acima, copie e cole na conversa.';
});

// Qualquer botão com data-conversa abre a folha com aquele texto.
document.addEventListener('click', (e) => {
  const alvo = (e.target as Element).closest<HTMLElement>('[data-conversa]');
  if (alvo) abrirConversa(alvo.dataset.conversa!);
});
