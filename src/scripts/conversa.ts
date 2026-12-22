import { copiar } from './copiar';

const folha = document.querySelector<HTMLDialogElement>('#conversa')!;
const texto = folha.querySelector('textarea')!;
const estado = folha.querySelector('[data-estado]')!;
const acao = folha.querySelector<HTMLAnchorElement>('[data-acao]')!;
const padrao = estado.innerHTML;

const ligar = () => {
  if (acao.dataset.acao === 'whatsapp') acao.href = `https://wa.me/${acao.dataset.numero}?text=${encodeURIComponent(texto.value)}`;
};

let montada = ''; // a última mensagem que o site montou: enquanto ela for a mesma, fica o que a pessoa escreveu por cima

/** Mostra a mensagem pronta para a pessoa conferir, mudar e enviar ao núcleo. */
export function abrirConversa(mensagem: string) {
  if (mensagem !== montada || !texto.value.trim()) texto.value = montada = mensagem;
  estado.innerHTML = padrao;
  ligar();
  folha.showModal();
}

texto.addEventListener('input', ligar);
acao.addEventListener('click', async () => {
  if (acao.dataset.acao === 'whatsapp') return;
  const ok = await copiar(texto.value, texto);
  estado.textContent = ok
    ? `Mensagem copiada. Agora cole na conversa com @${acao.dataset.conta} e envie. Se já enviou, pode fechar aqui.`
    : 'Não deu para copiar sozinho. Segure o dedo no texto acima, copie e cole na conversa.';
});
