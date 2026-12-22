// Frete estimado no próprio aparelho, pela distância até Curitiba. NÃO é cotação dos Correios: o preço de verdade depende do sistema deles.
// Valores de PAC por peso: referência de 2026 em primeirasolucao.com.br/ferramentas/calculadora-frete-correios. Peso cúbico: C x L x A / 6000.
// Faixas do Paraná: ceps.io/PR/faixas-de-cep. As dos outros estados são aproximadas, pela cidade principal.
import { PACOTES, type Pacote } from './catalogo.ts';

/** Começo do CEP, cidade de referência, latitude e longitude. Vale o começo mais comprido. */
const LUGARES: [string, string, number, number][] = [
  ...['80', '81', '82'].map((c): [string, string, number, number] => [c, 'Curitiba', -25.43, -49.27]),
  ['83', 'São José dos Pinhais', -25.53, -49.2], ['832', 'Paranaguá', -25.52, -48.51], ['833', 'Pinhais', -25.44, -49.19], ['836', 'Campo Largo', -25.46, -49.53], ['837', 'Araucária', -25.59, -49.41], ['8375', 'Lapa', -25.77, -49.72],
  ['84', 'Ponta Grossa', -25.09, -50.16], ['841', 'Castro', -24.79, -50.01], ['842', 'Telêmaco Borba', -24.32, -50.62], ['845', 'Irati', -25.47, -50.65], ['846', 'União da Vitória', -26.23, -51.09],
  ['85', 'Guarapuava', -25.39, -51.46], ['855', 'Pato Branco', -26.23, -52.67], ['856', 'Francisco Beltrão', -26.08, -53.05], ['857', 'Francisco Beltrão', -26.08, -53.05], ['858', 'Cascavel', -24.96, -53.46], ['8585', 'Foz do Iguaçu', -25.55, -54.59], ['8586', 'Foz do Iguaçu', -25.55, -54.59], ['8587', 'Foz do Iguaçu', -25.55, -54.59], ['859', 'Toledo', -24.72, -53.74],
  ['86', 'Londrina', -23.31, -51.16], ['863', 'Cornélio Procópio', -23.18, -50.65], ['864', 'Jacarezinho', -23.16, -49.97], ['867', 'Arapongas', -23.42, -51.42], ['868', 'Apucarana', -23.55, -51.46], ['869', 'Apucarana', -23.55, -51.46],
  ['87', 'Maringá', -23.42, -51.94], ['872', 'Cianorte', -23.66, -52.61], ['873', 'Campo Mourão', -24.05, -52.38], ['875', 'Umuarama', -23.77, -53.32], ['877', 'Paranavaí', -23.08, -52.46], ['879', 'Paranavaí', -23.08, -52.46],
  ['88', 'Florianópolis', -27.6, -48.55], ['885', 'Lages', -27.82, -50.33], ['888', 'Criciúma', -28.68, -49.37], ['89', 'Blumenau', -26.92, -49.07], ['892', 'Joinville', -26.3, -48.85], ['898', 'Chapecó', -27.1, -52.62],
  ...['90', '91', '92', '93', '94'].map((c): [string, string, number, number] => [c, 'Porto Alegre', -30.03, -51.22]), ['95', 'Caxias do Sul', -29.17, -51.18], ['96', 'Pelotas', -31.77, -52.34], ['97', 'Santa Maria', -29.69, -53.81], ['98', 'Cruz Alta', -28.64, -53.61], ['99', 'Passo Fundo', -28.26, -52.41],
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((c): [string, string, number, number] => [c, 'São Paulo', -23.55, -46.63]), ['11', 'Santos', -23.96, -46.33], ['12', 'São José dos Campos', -23.19, -45.88], ['13', 'Campinas', -22.91, -47.06], ['14', 'Ribeirão Preto', -21.18, -47.81], ['15', 'São José do Rio Preto', -20.82, -49.38], ['16', 'Araçatuba', -21.21, -50.43], ['17', 'Bauru', -22.31, -49.06], ['18', 'Sorocaba', -23.5, -47.46], ['19', 'Presidente Prudente', -22.13, -51.39],
  ...['20', '21', '22', '23', '24', '25', '26'].map((c): [string, string, number, number] => [c, 'Rio de Janeiro', -22.91, -43.17]), ['27', 'Volta Redonda', -22.52, -44.1], ['28', 'Campos dos Goytacazes', -21.75, -41.32], ['29', 'Vitória', -20.32, -40.34],
  ...['30', '31', '32', '33', '34'].map((c): [string, string, number, number] => [c, 'Belo Horizonte', -19.92, -43.94]), ['35', 'Governador Valadares', -18.85, -41.95], ['36', 'Juiz de Fora', -21.76, -43.35], ['37', 'Varginha', -21.55, -45.43], ['38', 'Uberlândia', -18.92, -48.28], ['39', 'Montes Claros', -16.73, -43.86],
  ...['40', '41', '42', '43'].map((c): [string, string, number, number] => [c, 'Salvador', -12.97, -38.5]), ['44', 'Feira de Santana', -12.27, -38.97], ['45', 'Vitória da Conquista', -14.87, -40.84], ['46', 'Vitória da Conquista', -14.87, -40.84], ['47', 'Barreiras', -12.15, -45], ['48', 'Alagoinhas', -12.14, -38.42], ['49', 'Aracaju', -10.91, -37.07],
  ...['50', '51', '52', '53', '54'].map((c): [string, string, number, number] => [c, 'Recife', -8.05, -34.88]), ['55', 'Caruaru', -8.28, -35.98], ['56', 'Petrolina', -9.39, -40.5], ['57', 'Maceió', -9.67, -35.74], ['58', 'João Pessoa', -7.12, -34.85], ['59', 'Natal', -5.79, -35.21],
  ['60', 'Fortaleza', -3.73, -38.53], ['61', 'Fortaleza', -3.73, -38.53], ['62', 'Sobral', -3.69, -40.35], ['63', 'Juazeiro do Norte', -7.21, -39.32], ['64', 'Teresina', -5.09, -42.8], ['65', 'São Luís', -2.53, -44.3],
  ['66', 'Belém', -1.46, -48.49], ['67', 'Belém', -1.46, -48.49], ['68', 'Santarém', -2.44, -54.7], ['689', 'Macapá', 0.03, -51.07], ['69', 'Manaus', -3.12, -60.02], ['693', 'Boa Vista', 2.82, -60.67], ['699', 'Rio Branco', -9.97, -67.81],
  ...['70', '71', '72', '73'].map((c): [string, string, number, number] => [c, 'Brasília', -15.79, -47.88]), ['74', 'Goiânia', -16.69, -49.25], ['75', 'Goiânia', -16.69, -49.25], ['76', 'Goiânia', -16.69, -49.25], ['768', 'Porto Velho', -8.76, -63.9], ['769', 'Porto Velho', -8.76, -63.9], ['77', 'Palmas', -10.18, -48.33], ['78', 'Cuiabá', -15.6, -56.1], ['79', 'Campo Grande', -20.47, -54.62],
];
const TABELA = new Map(LUGARES.map(([comeco, ...resto]) => [comeco, resto]));
/** PAC para perto de Curitiba: até tantos quilos, tantos reais. */
const PAC: [number, number][] = [[1, 18.5], [2, 24], [5, 32], [10, 48], [20, 78]];

export interface Opcao { id: 'PAC' | 'SEDEX'; preco: number; dias: number }
export interface Frete { cidade: string; km: number; opcoes: Opcao[] }

export const limparCep = (t: string) => t.replace(/\D/g, '').slice(0, 8);
export const formatarCep = (t: string) => limparCep(t).replace(/^(\d{5})(\d)/, '$1-$2');

/** Peso que conta para o preço: o maior entre a balança e o tamanho, com as peças empilhadas. */
export function pesoCobrado(pacotes: Pacote[]) {
  const soma = (f: (p: (typeof PACOTES)[Pacote]) => number) => pacotes.reduce((s, p) => s + f(PACOTES[p]), 0);
  return Math.max(soma((p) => p.peso), soma((p) => (p.comprimento * p.largura * p.altura) / 6000));
}

/** Null quando o CEP está incompleto ou não existe faixa para ele. */
export function calcularFrete(cep: string, pacotes: Pacote[]): Frete | null {
  const n = limparCep(cep);
  const achado = n.length === 8 && [4, 3, 2].map((t) => TABELA.get(n.slice(0, t))).find(Boolean);
  if (!achado || !pacotes.length) return null;
  const [cidade, lat, lon] = achado as [string, number, number];
  const rad = Math.PI / 180, [, , lat0, lon0] = LUGARES[0];
  const a = Math.sin(((lat - lat0) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(lat0 * rad) * Math.sin(((lon - lon0) * rad) / 2) ** 2;
  const km = Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 1.25); // estrada dá uns 25% a mais que a linha reta
  const peso = pesoCobrado(pacotes), caixas = Math.ceil(peso / 20);
  const base = PAC.find(([ate]) => peso / caixas <= ate)![1] * caixas;
  // até 1.000 km o frete sobe 35%; dali até 4.000 km, mais 60%
  const longe = 1 + 0.35 * Math.min(1, km / 1000) + 0.6 * Math.min(1, Math.max(0, km - 1000) / 3000);
  const redondo = (v: number) => Math.round(v * 10) / 10;
  return { cidade, km, opcoes: [
    { id: 'PAC', preco: redondo(base * longe), dias: Math.min(15, 5 + Math.ceil(km / 350)) },
    { id: 'SEDEX', preco: redondo(base * longe * 1.65), dias: Math.min(6, 1 + Math.ceil(km / 700)) },
  ] };
}
