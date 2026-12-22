/**
 * Sessoes.gs — registro das sessões de jogo (página Sessões).
 */

function salvarSessao(dados) {
  const inicio = validarHora_(texto_(dados.inicio), 'início');
  const fim = validarHora_(texto_(dados.fim), 'fim');
  const sessao = {
    id: texto_(dados.id),
    jogo_id: texto_(dados.jogo_id),
    data: validarData_(texto_(dados.data)),
    inicio: inicio,
    fim: fim,
    duracao_min: calcularDuracao_(inicio, fim),
    comentario: limparComentario_(dados.comentario)
  };
  comLock_(function () {
    exigirJogo_(sessao.jogo_id);
    Repositorio.salvar(TABELAS.sessoes, sessao);
  });
  return carregarDados();
}

function excluirSessao(id) {
  comLock_(function () { Repositorio.excluir(TABELAS.sessoes, id); });
  return carregarDados();
}
