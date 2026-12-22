/**
 * Ajustes.gs — pesos das categorias e pasta do Drive (página Ajustes).
 */

/** Pesos atuais; categorias sem peso na planilha recebem o padrão (e ele é gravado). */
function lerPesos_() {
  const linhas = Repositorio.listar(TABELAS.config);
  const pesos = {};
  let faltando = false;
  CATEGORIAS.forEach(function (c) {
    const linha = linhas.filter(function (l) { return l.categoria === c.chave; })[0];
    if (linha && linha.peso != null && isFinite(linha.peso)) {
      pesos[c.chave] = linha.peso;
    } else {
      pesos[c.chave] = PESOS_PADRAO[c.chave];
      faltando = true;
    }
  });
  if (faltando) gravarPesos_(pesos);
  return pesos;
}

function gravarPesos_(pesos) {
  Repositorio.substituirTudo(TABELAS.config, CATEGORIAS.map(function (c) {
    return { categoria: c.chave, peso: pesos[c.chave] };
  }));
}

function salvarPesos(dados) {
  const pesos = {};
  let soma = 0;
  CATEGORIAS.forEach(function (c) {
    const bruto = dados[c.chave];
    const n = Number(String(bruto).replace(',', '.'));
    if (bruto === '' || bruto == null || !isFinite(n) || n < 0) {
      throw new Error('Peso inválido para ' + c.rotulo + '. Use um número maior ou igual a 0.');
    }
    pesos[c.chave] = n;
    soma += n;
  });
  if (soma <= 0) throw new Error('Pelo menos uma categoria precisa ter peso maior que 0.');
  comLock_(function () { gravarPesos_(pesos); });
  return carregarDados();
}

function lerAjustes_() {
  const ajustes = { pasta_drive_id: '', pasta_nome: '' };
  Repositorio.listar(TABELAS.ajustes).forEach(function (l) {
    if (l.chave in ajustes) ajustes[l.chave] = l.valor;
  });
  return ajustes;
}

/** Aceita o ID da pasta ou o link copiado do Drive. Vazio desativa o envio de imagens. */
function salvarAjustes(dados) {
  const pastaId = extrairIdPasta_(texto_(dados.pasta_drive_id));
  const pastaNome = pastaId ? obterPasta_(pastaId).getName() : '';
  comLock_(function () {
    Repositorio.substituirTudo(TABELAS.ajustes, [
      { chave: 'pasta_drive_id', valor: pastaId },
      { chave: 'pasta_nome', valor: pastaNome }
    ]);
  });
  return carregarDados();
}
