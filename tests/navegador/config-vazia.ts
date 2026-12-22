// O site sem nada preenchido, do jeito que ele nasce. Assim estes testes não mudam quando o núcleo preenche src/config/site.ts.
import * as real from '../../src/config/site';

export const { site } = real;
export const pessoas: typeof real.pessoas = [];
export const contato = { ...real.contato, whatsapp: '', formulario: '', responsavel: '', contatoPrivacidade: '' };
export const pix = { chave: '', titular: '', cnpj: '', cidade: '' };
export const mailClub = { preco: '', itens: '', estreia: '', linkAssinatura: '', vendedor: '' };
export const pixAtivo = false, mailClubAberto = false, formularioAtivo = false, canal = 'Instagram';
