import assert from 'node:assert/strict';
import { test } from 'node:test';
import jsqr from 'jsqr';
import qrcode from 'qrcode-generator';
import { chavePix, codigoPix, crc16, lerValor } from '../src/lib/pix.ts';

// Exemplo oficial do Manual de Padrões para Iniciação do Pix (Banco Central).
const OFICIAL = '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D';
const dados = { chave: '123e4567-e12b-12d1-a456-426655440000', titular: 'Fulano de Tal', cidade: 'BRASILIA' };

/** Lê o código campo a campo, como o app do banco faz. */
function ler(codigo) {
  const campos = {};
  for (let i = 0; i < codigo.length;) {
    const id = codigo.slice(i, i + 2), n = Number(codigo.slice(i + 2, i + 4));
    campos[id] = codigo.slice(i + 4, i + 4 + n);
    assert.equal(campos[id].length, n, `campo ${id} com tamanho errado`);
    i += 4 + n;
  }
  return campos;
}

test('gera o mesmo código do exemplo oficial', () => {
  assert.equal(codigoPix(dados), OFICIAL);
  assert.equal(crc16(OFICIAL.slice(0, -4)), '1D3D');
});

test('valor, nome com acento e cidade longa seguem o padrão', () => {
  const c = ler(codigoPix({ chave: 'a@b.org', titular: 'Associação Paranaense de Ações Cívicas', cidade: 'São José dos Pinhais', valor: 50, txid: 'MBL-PARANÁ' }));
  assert.equal(c['54'], '50.00');
  assert.equal(c['59'], 'Associacao Paranaense de');
  assert.equal(c['60'], 'Sao Jose dos Pi');
  assert.equal(ler(c['26'])['01'], 'a@b.org');
  assert.match(ler(c['62'])['05'], /^[A-Za-z0-9]{1,25}$/);
  assert.match(codigoPix(dados), /^[\x20-\x7e]+$/);
});

test('põe a chave no formato do Banco Central e recusa a que iria para outra pessoa', () => {
  const certas = {
    '+55 (41) 99999-8888': '+5541999998888', '+554133334444': '+554133334444', ' Pix@NucleoPR.org.br ': 'pix@nucleopr.org.br',
    '12.345.678/0001-90': '12345678000190', '12.abc.345/01de-35': '12ABC34501DE35', '123E4567-E12B-12D1-A456-426655440000': '123e4567-e12b-12d1-a456-426655440000',
  };
  for (const [bruta, certa] of Object.entries(certas)) assert.equal(chavePix(bruta), certa);
  for (const errada of ['', ' ', '41999998888', '(41) 99999-8888', '5541999999999', '123.456.789-09', 'pix', 'a@b']) assert.throws(() => chavePix(errada), /Chave Pix fora do padrão/, errada);
});

test('recusa chave vazia e valor impossível', () => {
  assert.throws(() => codigoPix({ ...dados, chave: ' ' }));
  for (const valor of [0, -1, NaN, Infinity]) assert.throws(() => codigoPix({ ...dados, valor }));
});

test('entende valores do jeito que se escreve no Brasil', () => {
  const casos = { '35': 35, '35,5': 35.5, 'R$ 1.234,50': 1234.5, '1.000': 1000, '10.50': 10.5, '': null, 'abc': null, '0': null };
  for (const [texto, esperado] of Object.entries(casos)) assert.equal(lerValor(texto), esperado, texto);
});

test('o QR Code gerado volta a ser o mesmo código', () => {
  const codigo = codigoPix({ ...dados, valor: 20, txid: 'MBLPARANA' });
  const q = qrcode(0, 'M');
  q.addData(codigo);
  q.make();
  const n = q.getModuleCount(), px = 6, lado = (n + 8) * px, imagem = new Uint8ClampedArray(lado * lado * 4).fill(255);
  for (let y = 0; y < n * px; y++) for (let x = 0; x < n * px; x++) {
    if (!q.isDark(Math.floor(y / px), Math.floor(x / px))) continue;
    const i = ((y + 4 * px) * lado + x + 4 * px) * 4;
    imagem[i] = 7; imagem[i + 1] = 28; imagem[i + 2] = 64; // a tinta usada no site
  }
  assert.equal((jsqr.default ?? jsqr)(imagem, lado, lado)?.data, codigo);
});
