/** Seis regiões, nomeadas pelo DDD predominante. Não use para afirmar o DDD de uma cidade: Rio Negro é 47 e Barracão é 49. */
export interface Regiao { id: number; nome: string; em: string; selo: string; alt: string }

export const regioes: Regiao[] = [
  { id: 41, nome: 'Curitiba, RMC e Litoral', em: 'na região de Curitiba e Litoral', selo: 'Estufa do Jardim Botânico', alt: 'Selo ilustrado com a estufa do Jardim Botânico de Curitiba' },
  { id: 42, nome: 'Campos Gerais e Centro-Sul', em: 'nos Campos Gerais e Centro-Sul', selo: 'Taça de Vila Velha', alt: 'Selo ilustrado com a Taça de Vila Velha, em Ponta Grossa' },
  { id: 43, nome: 'Norte', em: 'no Norte do Paraná', selo: 'Ramo de café', alt: 'Selo ilustrado com um ramo de café sobre terra roxa' },
  { id: 44, nome: 'Noroeste', em: 'no Noroeste do Paraná', selo: 'Catedral de Maringá', alt: 'Selo ilustrado com a Catedral de Maringá' },
  { id: 45, nome: 'Oeste', em: 'no Oeste do Paraná', selo: 'Cataratas do Iguaçu', alt: 'Selo ilustrado com as Cataratas do Iguaçu' },
  { id: 46, nome: 'Sudoeste', em: 'no Sudoeste do Paraná', selo: 'Araucárias', alt: 'Selo ilustrado com duas araucárias' },
];

export const regiao = (id: number) => regioes.find((r) => r.id === id);
