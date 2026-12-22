/**
 * Jogos.gs — biblioteca: cadastro de jogos, plataformas e migração de status antigos.
 */

/** Lista de plataformas que você tem, na ordem da aba "Plataformas". */
function listarPlataformas_() {
  return unicos_(Repositorio.listar(TABELAS.plataformas).map(function (p) { return p.nome; }));
}

/** Jogos já com status antigos convertidos (a correção também é gravada na planilha). */
function listarJogos_() {
  const jogos = Repositorio.listar(TABELAS.jogos);
  const antigos = jogos.filter(function (j) { return STATUS_MIGRADOS[j.status]; });
  if (antigos.length) {
    comLock_(function () {
      antigos.forEach(function (j) {
        j.status = STATUS_MIGRADOS[j.status];
        Repositorio.salvar(TABELAS.jogos, j);
      });
    });
  }
  return jogos;
}

function exigirJogo_(jogoId) {
  const jogo = Repositorio.buscar(TABELAS.jogos, jogoId);
  if (!jogo) throw new Error('Selecione um jogo válido da biblioteca.');
  return jogo;
}

/**
 * Converte as plataformas escolhidas para a grafia da aba "Plataformas".
 * Aceita também as que o jogo já tinha (caso uma tenha saído da aba depois).
 */
function normalizarPlataformas_(escolhidas, anteriores) {
  const permitidas = listarPlataformas_().concat(anteriores);
  const invalidas = [];
  const oficiais = escolhidas.map(function (p) {
    const oficial = permitidas.filter(function (x) { return x.toLowerCase() === p.toLowerCase(); })[0];
    if (!oficial) invalidas.push(p);
    return oficial;
  });
  if (invalidas.length) {
    throw new Error('Plataforma não cadastrada: ' + invalidas.join(', ') + '. Adicione na aba "Plataformas" da planilha.');
  }
  return unicos_(oficiais);
}

function separarPlataformas_(texto) {
  return texto ? texto.split(',').map(texto_).filter(String) : [];
}

function salvarJogo(dados) {
  const id = texto_(dados.id);
  const nome = texto_(dados.nome);
  const status = texto_(dados.status);
  if (!nome) throw new Error('Informe o nome do jogo.');
  if (STATUS.indexOf(status) === -1) throw new Error('Status inválido.');
  const escolhidas = (Array.isArray(dados.plataformas) ? dados.plataformas : []).map(texto_).filter(String);
  const novaImagem = dados.imagem && dados.imagem.base64 ? dados.imagem : null;
  let imagemAntiga = '';
  let salvo;

  comLock_(function () {
    const existentes = Repositorio.listar(TABELAS.jogos);
    const atual = id ? existentes.filter(function (j) { return j.id === id; })[0] : null;
    if (id && !atual) throw new Error('Jogo não encontrado.');
    const duplicado = existentes.some(function (j) { return j.nome.toLowerCase() === nome.toLowerCase() && j.id !== id; });
    if (duplicado) throw new Error('Já existe um jogo com esse nome na biblioteca.');

    // Valida tudo antes de enviar a imagem, para não deixar arquivo órfão no Drive
    const plataformas = normalizarPlataformas_(escolhidas, atual ? separarPlataformas_(atual.plataformas) : []);

    imagemAntiga = atual ? atual.imagem_id : '';
    let imagemId = imagemAntiga;
    if (novaImagem) imagemId = salvarImagemNoDrive_(novaImagem, nome);
    else if (dados.remover_imagem) imagemId = '';

    salvo = Repositorio.salvar(TABELAS.jogos, {
      id: id,
      nome: nome,
      plataformas: plataformas.join(', '),
      possui: dados.possui === 'Sim' ? 'Sim' : 'Não',
      status: status,
      data_adicao: atual ? atual.data_adicao : hoje_(),
      observacoes: texto_(dados.observacoes),
      imagem_id: imagemId
    });
  });

  // A imagem substituída ou removida vai para a lixeira do Drive (recuperável por 30 dias)
  if (imagemAntiga && imagemAntiga !== salvo.imagem_id) moverParaLixeira_(imagemAntiga);
  return carregarDados();
}

function excluirJogo(id) {
  let imagemId = '';
  comLock_(function () {
    const jogo = exigirJogo_(id);
    const sessoes = Repositorio.listar(TABELAS.sessoes).filter(function (s) { return s.jogo_id === id; }).length;
    const reviews = Repositorio.listar(TABELAS.reviews).filter(function (r) { return r.jogo_id === id; }).length;
    if (sessoes || reviews) {
      throw new Error('Este jogo tem ' + sessoes + ' sessão(ões) e ' + reviews +
        ' review(s). Exclua esses registros antes de remover o jogo.');
    }
    imagemId = jogo.imagem_id;
    Repositorio.excluir(TABELAS.jogos, id);
  });
  if (imagemId) moverParaLixeira_(imagemId);
  return carregarDados();
}
