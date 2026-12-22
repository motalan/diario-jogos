/* Simulação do Apps Script no navegador (só para o preview). */
(function () {
  class Aba {
    constructor() { this.dados = []; this.maxLinhas = 1000; }
    getLastRow() { return this.dados.length; }
    getMaxRows() { return this.maxLinhas; }
    insertRowsAfter(_, n) { this.maxLinhas += n; }
    setFrozenRows() {}
    deleteRow(n) { this.dados.splice(n - 1, 1); }
    getRange(l, c, nl = 1, nc = 1) {
      const aba = this;
      const f = {
        getValues() {
          const out = [];
          for (let i = 0; i < nl; i++) {
            const linha = aba.dados[l - 1 + i] || [];
            out.push(Array.from({ length: nc }, (_, j) => (linha[c - 1 + j] ?? '')));
          }
          return out;
        },
        getDisplayValues() { return f.getValues().map(r => r.map(String)); },
        setValues(v) {
          v.forEach((linha, i) => {
            while (aba.dados.length < l + i) aba.dados.push([]);
            linha.forEach((x, j) => { aba.dados[l - 1 + i][c - 1 + j] = x; });
          });
          return f;
        },
        setNumberFormats() { return f; },
        setFontWeight() { return f; },
        clearContent() {
          for (let i = 0; i < nl; i++) { const r = aba.dados[l - 1 + i]; if (r) for (let j = 0; j < nc; j++) r[c - 1 + j] = ''; }
          while (aba.dados.length && aba.dados[aba.dados.length - 1].every(x => x === '')) aba.dados.pop();
          return f;
        }
      };
      return f;
    }
  }
  const abas = (window.__abas = {});
  let n = 0;
  const pad = x => String(x).padStart(2, '0');
  window.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: k => abas[k] || null, insertSheet: k => (abas[k] = new Aba()) }) };
  window.DriveApp = {
    Access: {}, Permission: {},
    getFolderById: () => ({ getName: () => 'Capas do diário', createFile: () => { const id = 'capa-' + (++n); return { getId: () => id, setSharing() {} }; } }),
    getFileById: () => ({ setTrashed() {} })
  };
  window.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  window.Session = { getScriptTimeZone: () => 'America/Sao_Paulo' };
  window.Utilities = {
    getUuid: () => 'id-' + (++n),
    formatDate: d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    base64Decode: s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)),
    newBlob: () => ({})
  };
  window.console.warn = () => {};

  // google.script.run: chama a função do "servidor" com cópia JSON dos dados, de forma assíncrona
  const runner = (ok, falha) => new Proxy({}, {
    get: (_, nome) => (...args) => setTimeout(() => {
      try { ok(JSON.parse(JSON.stringify(window[nome](...JSON.parse(JSON.stringify(args)))))); }
      catch (e) { (falha || console.error)(new Error(e.message)); }
    }, 30)
  });
  window.google = { script: { run: { withSuccessHandler: ok => ({ withFailureHandler: falha => runner(ok, falha) }) } } };

  // Capas de exemplo (gradientes) no lugar das imagens do Drive
  const cores = [['#3b2a6b', '#c9a227'], ['#5c1a1a', '#e05d2c'], ['#1b2433', '#7fb3d5'], ['#1d3c6e', '#e86fa8'],
    ['#3a1037', '#e0455f'], ['#214d2c', '#f2c14e'], ['#2b1d14', '#b07a3c'], ['#13324a', '#5ad1c8'], ['#1a1f4d', '#f08a3c']];
  window.trocarCapasDeExemplo = function () {
    window.urlImagem = function (id) {
      const i = (parseInt(String(id).replace(/\D/g, ''), 10) || 0) % cores.length;
      const [a, b] = cores[i];
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='360'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='240' height='360' fill='url(#g)'/><circle cx='176' cy='84' r='50' fill='rgba(255,255,255,.16)'/><path d='M0 280 Q80 214 160 268 T240 246 V360 H0Z' fill='rgba(0,0,0,.28)'/></svg>`;
      return 'data:image/svg+xml,' + encodeURIComponent(svg);
    };
    window.urlImagemReserva = window.urlImagem;
  };
})();
