// O site como ele fica quando o núcleo preenche tudo. Todos os dados daqui são fictícios.
import * as real from '../../src/config/site';

export const { site } = real;
export const pessoas = [{ nome: 'Pessoa de Teste', papel: 'Coordenação de teste.', link: 'https://mbl.org.br/porta-vozes/teste' }];
export const contato = {
  instagram: 'mblparana', whatsapp: '+55 (41) 90000-0000', formulario: 'https://planilha.invalid/exec',
  responsavel: 'Associação de Teste', contatoPrivacidade: 'privacidade@teste.invalid',
};
export const pix = { chave: '123e4567-e12b-12d1-a456-426655440000', titular: 'Associação de Teste do Paraná', cnpj: '00.000.000/0001-91', cidade: 'Curitiba' };
export const mailClub = { preco: 'R$ 1 por mês', itens: 'carta, postal e adesivo', estreia: 'janeiro de 2099', linkAssinatura: 'https://assinatura.invalid/', vendedor: 'Associação de Teste, CNPJ 00.000.000/0001-91' };
export const pixAtivo = true, mailClubAberto = true, formularioAtivo = true, canal = 'WhatsApp';
