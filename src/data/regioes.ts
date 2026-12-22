/** Seis regiões, numeradas pelo DDD predominante. Não use para afirmar o DDD de uma cidade: Rio Negro é 47, Barracão é 49 e Palotina, no Oeste, é 44. */
export interface Regiao { id: number; nome: string; selo: string; alt: string }

export const regioes: Regiao[] = [
  { id: 41, nome: 'Grande Curitiba e Litoral', selo: 'Estufa do Jardim Botânico', alt: 'Selo ilustrado com a estufa do Jardim Botânico de Curitiba' },
  { id: 42, nome: 'Campos Gerais e Centro-Sul', selo: 'Taça de Vila Velha', alt: 'Selo ilustrado com a Taça de Vila Velha, em Ponta Grossa' },
  { id: 43, nome: 'Norte', selo: 'Ramo de café', alt: 'Selo ilustrado com um ramo de café sobre terra roxa' },
  { id: 44, nome: 'Noroeste', selo: 'Catedral de Maringá', alt: 'Selo ilustrado com a Catedral de Maringá' },
  { id: 45, nome: 'Oeste', selo: 'Cataratas do Iguaçu', alt: 'Selo ilustrado com as Cataratas do Iguaçu' },
  { id: 46, nome: 'Sudoeste', selo: 'Araucárias', alt: 'Selo ilustrado com duas araucárias' },
];

export const regiao = (id: number) => regioes.find((r) => r.id === id);
