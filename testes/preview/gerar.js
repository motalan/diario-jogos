/**
 * Gera preview.html: o app inteiro rodando no navegador, com o backend de verdade (.gs)
 * sobre uma planilha simulada em memória. Serve para testar telas e fluxos sem o Google.
 *
 *   node testes/preview/gerar.js [--vazio]   ->  testes/preview/preview.html
 *
 * As fontes vêm do Google Fonts no app real; aqui usam cópias locais (pasta fontes/), se existirem.
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', '..', 'src');
const ORDEM_GS = ['Config', 'Util', 'Repositorio', 'Jogos', 'Sessoes', 'Reviews', 'Ajustes', 'Imagens', 'Api'];
const vazio = process.argv.includes('--vazio');
const fluxo = process.argv.includes('--fluxo');
const ler = nome => fs.readFileSync(path.join(SRC, nome), 'utf8');

const mocks = fs.readFileSync(path.join(__dirname, 'mocks-navegador.js'), 'utf8');
const backend = ORDEM_GS.map(n => `// ---- ${n}.gs ----\n${ler(n + '.gs')}`).join('\n');
const semente = vazio ? '' : fs.readFileSync(path.join(__dirname, 'dados-exemplo.js'), 'utf8');

let html = ler('Index.html').replace(/<\?!= include\('([\w]+)'\); \?>/g, (_, nome) => {
  const conteudo = ler(nome + '.html');
  // antes da inicialização: capas de exemplo no lugar das imagens do Drive
  return nome === 'js_main' ? `<script>window.trocarCapasDeExemplo && trocarCapasDeExemplo();</script>\n${conteudo}` : conteudo;
});

const fontesLocais = path.join(__dirname, 'fontes', 'fontes.css');
if (fs.existsSync(fontesLocais)) {
  html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>/, '<link rel="stylesheet" href="fontes/fontes.css">');
}
html = html.replace('</head>', `<script>\n${mocks}\n${backend}\n${semente}\n</script>\n</head>`);
const extra = fs.readFileSync(path.join(__dirname, fluxo ? 'fluxo.js' : 'acoes.js'), 'utf8');
const fim = html.lastIndexOf('</body>'); // a última: o código do app contém a string "</body>"
html = html.slice(0, fim) + `<script>\n${extra}\n</script>\n` + html.slice(fim);
const saida = fluxo ? 'fluxo.html' : 'preview.html';
fs.writeFileSync(path.join(__dirname, saida), html);
console.log(saida + ' gerado' + (vazio ? ' (sem dados)' : ''));
