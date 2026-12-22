/**
 * Api.gs — ponto de entrada: página web, menu da planilha e carga de dados.
 *
 * Funções chamadas pelo navegador (google.script.run), todas devolvem carregarDados():
 *   salvarJogo, excluirJogo            (Jogos.gs)
 *   salvarSessao, excluirSessao        (Sessoes.gs)
 *   salvarReview, excluirReview        (Reviews.gs)
 *   salvarPesos, salvarAjustes         (Ajustes.gs)
 * Funções terminadas em "_" são internas e não podem ser chamadas pelo navegador.
 */

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Diário de jogos')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Usado no Index.html para montar a página a partir de vários arquivos. */
function include(nomeArquivo) {
  return HtmlService.createHtmlOutputFromFile(nomeArquivo).getContent();
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Diário de jogos')
    .addItem('Configurar planilha', 'configurarPlanilha')
    .addToUi();
}

/** Cria as abas, cabeçalhos e pesos padrão. Pode rodar quantas vezes quiser. */
function configurarPlanilha() {
  Object.keys(TABELAS).forEach(function (k) { Repositorio.preparar(TABELAS[k]); });
  lerPesos_();
}

/** Tudo o que o app precisa, de uma vez. */
function carregarDados() {
  const pesos = lerPesos_();
  return {
    jogos: listarJogos_(),
    sessoes: Repositorio.listar(TABELAS.sessoes),
    reviews: listarReviewsComNota_(pesos),
    pesos: pesos,
    ajustes: lerAjustes_(),
    plataformas: listarPlataformas_(),
    constantes: { status: STATUS, categorias: CATEGORIAS }
  };
}
