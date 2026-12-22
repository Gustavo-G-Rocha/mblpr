/**
 * Seis macrorregiões, numeradas pelo DDD predominante. Não use para afirmar o DDD de uma cidade: Rio Negro é 47, Barracão é 49 e Palotina, no Oeste, é 44.
 * `curto` é o nome no pino, `de` completa "grupo ...", e x/y é a ponta do pino na medida do mapa (1000 x 701), longe das maiores cidades.
 */
export interface Regiao { id: number; nome: string; curto: string; de: string; x: number; y: number; selo: string; alt: string }

export const regioes: Regiao[] = [
  { id: 41, nome: 'Grande Curitiba e Litoral', curto: 'Curitiba e Litoral', de: 'da Grande Curitiba e Litoral', x: 850, y: 470, selo: 'Estufa do Jardim Botânico', alt: 'Selo ilustrado com a estufa do Jardim Botânico de Curitiba' },
  { id: 42, nome: 'Campos Gerais e Centro-Sul', curto: 'Campos Gerais', de: 'dos Campos Gerais e Centro-Sul', x: 600, y: 410, selo: 'Taça de Vila Velha', alt: 'Selo ilustrado com a Taça de Vila Velha, em Ponta Grossa' },
  { id: 43, nome: 'Norte', curto: 'Norte', de: 'do Norte', x: 635, y: 195, selo: 'Ramo de café', alt: 'Selo ilustrado com um ramo de café sobre terra roxa' },
  { id: 44, nome: 'Noroeste', curto: 'Noroeste', de: 'do Noroeste', x: 290, y: 160, selo: 'Catedral de Maringá', alt: 'Selo ilustrado com a Catedral de Maringá' },
  { id: 45, nome: 'Oeste', curto: 'Oeste', de: 'do Oeste', x: 105, y: 355, selo: 'Cataratas do Iguaçu', alt: 'Selo ilustrado com as Cataratas do Iguaçu' },
  { id: 46, nome: 'Sudoeste', curto: 'Sudoeste', de: 'do Sudoeste', x: 235, y: 520, selo: 'Araucárias', alt: 'Selo ilustrado com duas araucárias' },
];

export const regiao = (id: number) => regioes.find((r) => r.id === id);
