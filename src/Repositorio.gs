/**
 * Repositorio.gs — única camada que conversa com a planilha.
 * O resto do código trabalha com objetos simples ({ id, nome, ... }) e não sabe de linhas e colunas.
 *
 * Cache por execução: cada chamada do app (google.script.run) é uma execução nova,
 * então a mesma aba é lida da planilha no máximo uma vez por chamada, e o cache
 * é descartado ao gravar ou ao entrar num lock.
 */
const Repositorio = (function () {
  const abas = {};    // nome -> Sheet (já com cabeçalho conferido)
  const linhas = {};  // nome -> registros lidos

  function aba(t) {
    if (abas[t.nome]) return abas[t.nome];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(t.nome) || ss.insertSheet(t.nome);
    const n = t.colunas.length;
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, n).setValues([t.colunas]).setFontWeight('bold');
      sh.setFrozenRows(1);
    } else {
      // Migração: uma versão nova pode ter acrescentado colunas ao final
      const cabecalho = sh.getRange(1, 1, 1, n).getDisplayValues()[0];
      if (t.colunas.some(function (c, i) { return cabecalho[i] !== c; })) {
        sh.getRange(1, 1, 1, n).setValues([t.colunas]).setFontWeight('bold');
      }
    }
    abas[t.nome] = sh;
    return sh;
  }

  function formatos(t) {
    return t.colunas.map(function (c) { return t.numericas[c] || '@'; });
  }

  function paraObjeto(t, valores, exibidos, tz) {
    const obj = {};
    t.colunas.forEach(function (c, j) {
      const v = valores[j];
      if (t.numericas[c]) {
        obj[c] = v === '' ? null : Number(String(v).replace(',', '.'));
      } else if (v instanceof Date) {
        // Célula editada à mão que o Sheets converteu em data/hora
        if (COLUNAS_HORA.indexOf(c) >= 0) {
          const m = exibidos[j].match(/^(\d{1,2}):(\d{2})/);
          obj[c] = m ? ('0' + m[1]).slice(-2) + ':' + m[2] : exibidos[j];
        } else {
          obj[c] = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
        }
      } else {
        obj[c] = String(v).trim();
      }
    });
    return obj;
  }

  function paraLinha(t, obj) {
    return t.colunas.map(function (c) { return obj[c] == null ? '' : obj[c]; });
  }

  function lerDaPlanilha(t) {
    const sh = aba(t);
    const qtd = sh.getLastRow() - 1;
    if (qtd < 1) return [];
    const faixa = sh.getRange(2, 1, qtd, t.colunas.length);
    const valores = faixa.getValues();
    const exibidos = faixa.getDisplayValues();
    const tz = Session.getScriptTimeZone();
    return valores
      .map(function (linha, i) { return paraObjeto(t, linha, exibidos[i], tz); })
      .filter(function (o) { return o[t.colunas[0]]; }); // ignora linhas vazias
  }

  function escreverLinha(t, numeroLinha, obj) {
    const faixa = aba(t).getRange(numeroLinha, 1, 1, t.colunas.length);
    faixa.setNumberFormats([formatos(t)]);
    faixa.setValues([paraLinha(t, obj)]);
  }

  function numeroDaLinha(t, id) {
    const sh = aba(t);
    const qtd = sh.getLastRow() - 1;
    if (qtd < 1 || !id) return -1;
    const ids = sh.getRange(2, 1, qtd, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (ids[i][0] === id) return i + 2;
    }
    return -1;
  }

  function exigirChave(t) {
    if (!t.chave) throw new Error('A aba ' + t.nome + ' não tem registros individuais.');
  }

  return {
    /** Garante que a aba existe com o cabeçalho certo. */
    preparar: function (t) { aba(t); },

    /** Todos os registros (cópias: alterar o retorno não mexe no cache). */
    listar: function (t) {
      if (!linhas[t.nome]) linhas[t.nome] = lerDaPlanilha(t);
      return linhas[t.nome].map(function (o) { return Object.assign({}, o); });
    },

    buscar: function (t, id) {
      return this.listar(t).filter(function (o) { return o[t.chave] === id; })[0] || null;
    },

    /** Insere ou atualiza conforme o registro já tenha id. Devolve o registro com id. */
    salvar: function (t, obj) {
      exigirChave(t);
      const registro = Object.assign({}, obj);
      if (registro[t.chave]) {
        const n = numeroDaLinha(t, registro[t.chave]);
        if (n === -1) throw new Error('Registro não encontrado.');
        escreverLinha(t, n, registro);
      } else {
        registro[t.chave] = Utilities.getUuid();
        const sh = aba(t);
        const n = sh.getLastRow() + 1;
        if (n > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
        escreverLinha(t, n, registro);
      }
      delete linhas[t.nome];
      return registro;
    },

    excluir: function (t, id) {
      exigirChave(t);
      const n = numeroDaLinha(t, id);
      if (n === -1) throw new Error('Registro não encontrado.');
      aba(t).deleteRow(n);
      delete linhas[t.nome];
    },

    /** Reescreve a aba inteira (usado nas abas de configuração, que são pequenas). */
    substituirTudo: function (t, objs) {
      const sh = aba(t);
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, t.colunas.length).clearContent();
      if (objs.length) {
        const faixa = sh.getRange(2, 1, objs.length, t.colunas.length);
        faixa.setNumberFormats(objs.map(function () { return formatos(t); }));
        faixa.setValues(objs.map(function (o) { return paraLinha(t, o); }));
      }
      delete linhas[t.nome];
    },

    /** Descarta o cache de leitura (chamado ao entrar num lock, para ler o estado mais recente). */
    esquecerCache: function () {
      Object.keys(linhas).forEach(function (k) { delete linhas[k]; });
    }
  };
})();
