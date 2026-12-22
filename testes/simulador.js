/**
 * Simulador mínimo do Google Apps Script para testar o backend no Node.
 * Carrega os arquivos .gs num mesmo contexto (como o Apps Script faz) e
 * substitui SpreadsheetApp, DriveApp, LockService, Utilities e Session por versões em memória.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ORDEM = ['Config', 'Util', 'Repositorio', 'Jogos', 'Sessoes', 'Reviews', 'Ajustes', 'Imagens', 'Api'];

class Aba {
  constructor() { this.dados = []; this.maxLinhas = 1000; }
  getLastRow() { return this.dados.length; }
  getMaxRows() { return this.maxLinhas; }
  insertRowsAfter(_, n) { this.maxLinhas += n; }
  setFrozenRows() {}
  deleteRow(n) { this.dados.splice(n - 1, 1); }
  getRange(l, c, nl = 1, nc = 1) {
    if (l + nl - 1 > this.maxLinhas) throw new Error('Faixa fora da aba');
    const aba = this;
    const faixa = {
      getValues() {
        const out = [];
        for (let i = 0; i < nl; i++) {
          const linha = aba.dados[l - 1 + i] || [];
          out.push(Array.from({ length: nc }, (_, j) => linha[c - 1 + j] ?? ''));
        }
        return out;
      },
      getDisplayValues() { return faixa.getValues().map(r => r.map(String)); },
      setValues(v) {
        v.forEach((linha, i) => {
          while (aba.dados.length < l + i) aba.dados.push([]);
          linha.forEach((x, j) => { aba.dados[l - 1 + i][c - 1 + j] = x; });
        });
        return faixa;
      },
      setNumberFormats() { return faixa; },
      setFontWeight() { return faixa; },
      clearContent() {
        for (let i = 0; i < nl; i++) {
          const linha = aba.dados[l - 1 + i];
          if (linha) for (let j = 0; j < nc; j++) linha[c - 1 + j] = '';
        }
        while (aba.dados.length && aba.dados[aba.dados.length - 1].every(x => x === '')) aba.dados.pop();
        return faixa;
      }
    };
    return faixa;
  }
}

function criarAmbiente({ hoje = '2026-12-21' } = {}) {
  const abas = {};
  const drive = { arquivos: {}, lixeira: [], pastas: { pasta1234567: 'Capas de jogos' } };
  let contador = 0;

  const contexto = {
    console: { log: console.log, warn() {}, error: console.error },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: n => abas[n] || null,
        insertSheet: n => (abas[n] = new Aba())
      })
    },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
      Permission: { VIEW: 'VIEW' },
      getFolderById(id) {
        if (!drive.pastas[id]) throw new Error('Pasta inexistente');
        return {
          getName: () => drive.pastas[id],
          createFile(blob) {
            const fid = 'arquivo' + (++contador);
            drive.arquivos[fid] = blob;
            return { getId: () => fid, setSharing() {} };
          }
        };
      },
      getFileById: id => ({ setTrashed: () => drive.lixeira.push(id) })
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getScriptTimeZone: () => 'America/Sao_Paulo', getEffectiveUser: () => ({ getEmail: () => 'dono@gmail.com' }) },
    Utilities: {
      getUuid: () => 'id' + (++contador),
      formatDate: () => hoje,
      base64Decode: s => Buffer.from(s, 'base64'),
      newBlob: (bytes, mime, nome) => ({ bytes, mime, nome })
    },
    HtmlService: {}
  };
  vm.createContext(contexto);
  ORDEM.forEach(nome => {
    const arquivo = path.join(__dirname, '..', 'src', nome + '.gs');
    vm.runInContext(fs.readFileSync(arquivo, 'utf8'), contexto, { filename: nome + '.gs' });
  });

  /** Executa código dentro do contexto (acessa consts como TABELAS). */
  const executar = codigo => vm.runInContext(codigo, contexto);
  /** Cria uma aba com linhas prontas (para simular planilhas antigas). */
  const criarAba = (nome, linhas) => { const a = new Aba(); a.dados = linhas; abas[nome] = a; return a; };
  /** Simula uma nova chamada do navegador (o cache do Repositorio é por execução). */
  const novaExecucao = () => executar('Repositorio.esquecerCache()');

  return { api: contexto, abas, drive, executar, criarAba, novaExecucao };
}

module.exports = { criarAmbiente };
