/**
 * Recebe os formulários do site e grava numa planilha do Google.
 *
 * Como ligar:
 * 1. Crie uma planilha numa conta do núcleo (não numa conta pessoal).
 * 2. Extensões > Apps Script. Apague o que houver e cole este arquivo.
 * 3. Implantar > Nova implantação > App da Web. Executar como: você. Quem pode acessar: qualquer pessoa.
 * 4. Copie a URL que termina em /exec para contato.formulario, em src/config/site.ts.
 * 5. Preencha também contato.responsavel e contato.contatoPrivacidade. Sem os três, o site não liga o formulário.
 * 6. Obrigatório, porque /privacidade/ promete apagar em até 12 meses: Acionadores > Adicionar > apagarAntigos, todo dia.
 * 7. Cole em GRUPOS, logo abaixo, o link de convite do grupo de WhatsApp de cada região. O site só recebe o link depois de o cadastro ser gravado.
 *    Mudou algo neste arquivo depois de publicar? Implantar > Gerenciar implantações > editar > Nova versão. A URL continua a mesma.
 *
 * Quem apoia um movimento político deixa aqui um dado sensível (LGPD, art. 5º, II).
 * Compartilhe a planilha só com quem precisa e nunca por link aberto.
 */

var MESES_GUARDADOS = 12;
/** Links https://chat.whatsapp.com/... Região vazia: o cadastro é gravado e o núcleo manda o link depois. */
var GRUPOS = {
  'Grande Curitiba e Litoral': '',
  'Campos Gerais e Centro-Sul': '',
  'Norte': '',
  'Noroeste': '',
  'Oeste': '',
  'Sudoeste': '',
};
var ABAS = {
  'grupo': ['nome', 'cidade', 'regiao', 'contato', 'aceite'],
  'mail-club': ['nome', 'cidade', 'faixa', 'contato', 'aceite'],
  'apoio': ['nome', 'cidade', 'formas', 'detalhe', 'contato', 'aceite'],
};

function doPost(e) {
  var trava = LockService.getScriptLock();
  try {
    trava.waitLock(10000);
    if (!e || !e.postData || e.postData.contents.length > 4000) return responder(false);
    var dados = JSON.parse(e.postData.contents);
    var campos = Object.prototype.hasOwnProperty.call(ABAS, dados.tipo) ? ABAS[dados.tipo] : null;
    // sem autorização e contato, nada é gravado
    if (!campos || dados.aceite !== 'sim' || !texto(dados.contato)) return responder(false);
    var grupo = dados.tipo === 'grupo';
    if (grupo && !Object.prototype.hasOwnProperty.call(GRUPOS, dados.regiao)) return responder(false);
    var aba = abrirAba(dados.tipo, campos);
    aba.appendRow([new Date()].concat(campos.map(function (c) { return texto(dados[c]); })));
    return responder(true, grupo ? GRUPOS[dados.regiao] : '');
  } catch (erro) {
    console.error(erro);
    return responder(false);
  } finally {
    trava.releaseLock();
  }
}

/** Corta o tamanho e impede que o texto vire fórmula na planilha. */
function texto(valor) {
  var t = String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim().slice(0, 400);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function abrirAba(nome, campos) {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  var aba = planilha.getSheetByName(nome);
  if (!aba) {
    aba = planilha.insertSheet(nome);
    aba.appendRow(['quando'].concat(campos));
    aba.setFrozenRows(1);
  }
  return aba;
}

function apagarAntigos() {
  var limite = new Date();
  limite.setMonth(limite.getMonth() - MESES_GUARDADOS);
  Object.keys(ABAS).forEach(function (nome) {
    var aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
    if (!aba) return;
    var datas = aba.getRange(1, 1, Math.max(aba.getLastRow(), 1), 1).getValues();
    for (var i = datas.length - 1; i > 0; i--) {
      if (datas[i][0] instanceof Date && datas[i][0] < limite) aba.deleteRow(i + 1);
    }
  });
}

function responder(ok, link) {
  return ContentService.createTextOutput(JSON.stringify(link ? { ok: ok, link: link } : { ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
