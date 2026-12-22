/**
 * Reviews.gs — reviews por categoria e cálculo da nota final.
 */

/** Média ponderada: Σ(nota × peso) / Σ pesos. Fator replay: Sim = 10, Não = 0. */
function calcularNotaFinal_(review, pesos) {
  let soma = 0;
  let totalPesos = 0;
  CATEGORIAS.forEach(function (c) {
    const peso = Number(pesos[c.chave]) || 0;
    const valor = c.booleano ? (review[c.chave] === 'Sim' ? 10 : 0) : Number(review[c.chave]);
    if (!isFinite(valor)) return;
    soma += valor * peso;
    totalPesos += peso;
  });
  return totalPesos ? Math.round((soma / totalPesos) * 100) / 100 : null;
}

function listarReviewsComNota_(pesos) {
  return Repositorio.listar(TABELAS.reviews).map(function (r) {
    r.nota_final = calcularNotaFinal_(r, pesos);
    return r;
  });
}

function salvarReview(dados) {
  const review = {
    id: texto_(dados.id),
    jogo_id: texto_(dados.jogo_id),
    data: validarData_(texto_(dados.data)),
    plataforma: texto_(dados.plataforma),
    comentario: limparComentario_(dados.comentario)
  };
  if (!review.plataforma) throw new Error('Informe a plataforma em que você jogou.');

  CATEGORIAS.forEach(function (c) {
    if (c.booleano) {
      if (dados[c.chave] !== 'Sim' && dados[c.chave] !== 'Não') {
        throw new Error('Informe se o ' + c.rotulo.toLowerCase() + ' é Sim ou Não.');
      }
      review[c.chave] = dados[c.chave];
    } else {
      review[c.chave] = validarNota_(dados[c.chave], c.rotulo);
    }
  });

  comLock_(function () {
    exigirJogo_(review.jogo_id);
    Repositorio.salvar(TABELAS.reviews, review);
  });
  return carregarDados();
}

function excluirReview(id) {
  comLock_(function () { Repositorio.excluir(TABELAS.reviews, id); });
  return carregarDados();
}
