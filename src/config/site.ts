/**
 * TUDO O QUE O NÚCLEO PRECISA PREENCHER ESTÁ NESTE ARQUIVO.
 * O que ficar vazio não aparece no site. Nenhuma chave, telefone ou preço é inventado no lugar.
 */

export const site = {
  nome: 'MBL Paraná',
  descricao: 'O núcleo do Paraná do Movimento Brasil Livre. Veja a loja, conheça o Mail Club e apoie o núcleo.',
  /**
   * false = versão de teste: buscadores não mostram o site, e o topo e o rodapé avisam que ainda não é canal oficial.
   * Mude para true quando a coordenação do Paraná aprovar o conteúdo.
   */
  aprovado: false,
  /** Onde /admin/ grava os produtos da loja: dono/repositório no GitHub. */
  repositorio: 'Gustavo-G-Rocha/mblpr',
};

export const contato = {
  /** Conta do núcleo no Instagram, sem @. É o canal que recebe as mensagens enquanto não houver WhatsApp nem planilha. */
  instagram: 'mblparana',
  /** WhatsApp do núcleo, só números, com 55 e DDD. Ex.: '5541999999999'. */
  whatsapp: '',
  /** URL do Google Apps Script (veja integracoes/google-apps-script.gs). Com ela, os formulários gravam em planilha. */
  formulario: '',
  /** Quem mantém o site e responde pelos dados (nome ou razão social), e o contato para pedidos de exclusão. O nome aparece no rodapé. */
  responsavel: '',
  contatoPrivacidade: '',
};

/** O bloco do Pix só aparece com os quatro campos preenchidos. Nunca use aqui a chave do MBL nacional nem a de partido. */
export const pix = {
  /** Telefone com +55 e DDD, e-mail, CNPJ ou chave aleatória. Se o formato estiver errado, o site não monta. */
  chave: '',
  titular: '',
  cnpj: '',
  cidade: '',
};

export const mailClub = {
  /** Quando estrear: preencha os cinco e a página troca a lista de interesse pela assinatura. */
  preco: '',
  itens: '',
  estreia: '',
  linkAssinatura: '',
  /** Quem vende e cobra, com nome e CNPJ. O Decreto 7.962/2013 manda mostrar isso na oferta. */
  vendedor: '',
};

/**
 * Porta-vozes ligados ao Paraná que têm ficha no site nacional.
 * Para incluir mais alguém, confirme o cargo com a coordenação e copie o formato.
 */
export const pessoas: { nome: string; papel: string; link: string }[] = [
  { nome: 'Pedro Deyrot', papel: 'Coordenador nacional do MBL e um dos fundadores. Foi criado em Curitiba.', link: 'https://mbl.org.br/porta-vozes/pedro-deyrot' },
  { nome: 'Gustavo Camillo', papel: 'Coordenador do MBL em Curitiba.', link: 'https://mbl.org.br/porta-vozes/gustavo-camillo' },
];

export const pixAtivo = Boolean(pix.chave && pix.titular && pix.cnpj && pix.cidade);
export const mailClubAberto = Boolean(mailClub.preco && mailClub.itens && mailClub.estreia && mailClub.linkAssinatura && mailClub.vendedor);
/** Formulário só liga com responsável declarado: dado de quem apoia movimento político é dado sensível na LGPD. */
export const formularioAtivo = Boolean(contato.formulario && contato.responsavel && contato.contatoPrivacidade);
/** Por onde saem as mensagens prontas. */
export const canal = contato.whatsapp ? 'WhatsApp' : 'Instagram';
