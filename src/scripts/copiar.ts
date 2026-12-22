/** Copia um texto. O campo de reserva cobre navegadores internos (Instagram, Facebook) que bloqueiam a API moderna. */
export async function copiar(texto: string, reserva?: HTMLTextAreaElement | HTMLInputElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    if (!reserva) return false;
    reserva.focus();
    reserva.select();
    return document.execCommand('copy');
  }
}
