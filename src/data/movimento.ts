// Textos adaptados de mbl.org.br, conferidos em 21/12/2026. Fatos do Paraná trazem a fonte.

export const redesNacionais = [
  { nome: 'YouTube', icone: 'youtube', link: 'https://www.youtube.com/@mblivre' },
  { nome: 'Instagram', icone: 'instagram', link: 'https://www.instagram.com/mblivre/' },
  { nome: 'X', icone: 'x', link: 'https://x.com/MBLivre' },
  { nome: 'Facebook', icone: 'facebook', link: 'https://www.facebook.com/mblivre' },
  { nome: 'TikTok', icone: 'tiktok', link: 'https://www.tiktok.com/@mblivre' },
] as const;

export const historia = [
  { ano: '2014', titulo: 'O MBL nasce', texto: 'Renan Santos, Kim Kataguiri, Pedro Deyrot, Alexandre Santos, Rafael Rizzo e outros criam o movimento. A primeira manifestação, no MASP, reúne cerca de 5 mil pessoas.' },
  { ano: '2015', titulo: 'A Marcha pela Liberdade', texto: 'Uma caminhada de 1.100 km, de São Paulo a Brasília, pede o impeachment de Dilma Rousseff. No mesmo ano acontece o primeiro congresso do MBL.' },
  { ano: '2016', titulo: 'O impeachment', texto: 'Dilma Rousseff deixa a Presidência. Nas eleições municipais, o MBL lança seus primeiros candidatos.' },
  {
    ano: '2025', titulo: 'Congresso em Curitiba', parana: true,
    texto: 'O encontro estadual do MBL reúne 380 pessoas em Curitiba, com debates e bandas formadas por membros.',
    fonte: { nome: 'Jornal de Beltrão', link: 'https://jornaldebeltrao.com.br/geral/lucas-backes-do-mbl-participou-do-encontro-estadual/' },
  },
];
