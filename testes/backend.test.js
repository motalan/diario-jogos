/**
 * Testes do backend. Rodar com:  node --test testes/
 */
const { test } = require('node:test');
const assert = require('node:assert');
const { criarAmbiente } = require('./simulador');

const PLATAFORMAS = [['nome'], ['PC'], ['PS5'], ['Switch']];
const img = { base64: Buffer.from('abc').toString('base64'), mimeType: 'image/jpeg' };

function ambiente() {
  const amb = criarAmbiente();
  amb.criarAba('Plataformas', PLATAFORMAS.map(l => [...l]));
  return amb;
}
const notasValidas = jogoId => ({
  jogo_id: jogoId, data: '2026-12-21', plataforma: 'PS5',
  jogabilidade: '9.5', historia: '8', direcao_arte: '10', trilha_sonora: '9', acessibilidade: '6', fator_replay: 'Sim'
});

test('configurarPlanilha cria as abas e os pesos padrão', () => {
  const { api, abas } = ambiente();
  api.configurarPlanilha();
  assert.deepStrictEqual(Object.keys(abas).sort(), ['Ajustes', 'Config', 'Jogos', 'Plataformas', 'Reviews', 'Sessoes']);
  const d = api.carregarDados();
  assert.strictEqual(d.pesos.jogabilidade, 30);
  assert.deepStrictEqual(d.plataformas, ['PC', 'PS5', 'Switch']);
});

test('jogos: cria, valida nome, status e plataformas', () => {
  const { api } = ambiente();
  let d = api.salvarJogo({ nome: 'Elden Ring', plataformas: ['pc', 'PS5', 'PC'], possui: 'Sim', status: 'Jogando' });
  assert.strictEqual(d.jogos[0].plataformas, 'PC, PS5', 'normaliza grafia e remove repetidos');
  assert.strictEqual(d.jogos[0].data_adicao, '2026-12-21');
  assert.throws(() => api.salvarJogo({ nome: 'elden ring', status: 'Zerado' }), /Já existe/);
  assert.throws(() => api.salvarJogo({ nome: 'X', status: 'Quero jogar' }), /Status inválido/);
  assert.throws(() => api.salvarJogo({ nome: 'X', plataformas: ['Xbox'], status: 'Na fila' }), /não cadastrada: Xbox/);
  assert.throws(() => api.salvarJogo({ nome: '', status: 'Na fila' }), /nome do jogo/);
});

test('jogos: edição mantém data e aceita plataforma que saiu da aba', () => {
  const { api, criarAba, novaExecucao } = ambiente();
  criarAba('Jogos', [
    ['id', 'nome', 'plataformas', 'possui', 'status', 'data_adicao', 'observacoes', 'imagem_id'],
    ['a1', 'Antigo', 'Xbox One', 'Sim', 'Zerado', '2025-01-01', '', '']
  ]);
  novaExecucao();
  const d = api.salvarJogo({ id: 'a1', nome: 'Antigo', plataformas: ['Xbox One', 'PC'], status: 'Zerado' });
  assert.strictEqual(d.jogos[0].plataformas, 'Xbox One, PC');
  assert.strictEqual(d.jogos[0].data_adicao, '2025-01-01');
});

test('migrações: status "Quero jogar" e colunas novas no final', () => {
  const { api, criarAba, abas } = ambiente();
  criarAba('Jogos', [
    ['id', 'nome', 'plataformas', 'possui', 'status', 'data_adicao', 'observacoes'],
    ['a1', 'Hades', 'PC', 'Sim', 'Quero jogar', '2026-01-01', '']
  ]);
  criarAba('Sessoes', [
    ['id', 'jogo_id', 'data', 'inicio', 'fim', 'duracao_min'],
    ['s1', 'a1', '2026-01-02', '10:00', '11:00', 60]
  ]);
  const d = api.carregarDados();
  assert.strictEqual(d.jogos[0].status, 'Na fila');
  assert.strictEqual(abas.Jogos.dados[1][4], 'Na fila', 'grava a correção');
  assert.strictEqual(abas.Jogos.dados[0][7], 'imagem_id');
  assert.strictEqual(abas.Sessoes.dados[0][6], 'comentario');
  assert.strictEqual(d.sessoes[0].comentario, '');
});

test('jogos: não exclui com sessões ou reviews', () => {
  const { api } = ambiente();
  const j = api.salvarJogo({ nome: 'Celeste', plataformas: ['Switch'], status: 'Zerado' }).jogos[0];
  let d = api.salvarSessao({ jogo_id: j.id, data: '2026-12-01', inicio: '20:00', fim: '21:00' });
  assert.throws(() => api.excluirJogo(j.id), /Exclua esses registros/);
  d = api.excluirSessao(d.sessoes[0].id);
  d = api.excluirJogo(j.id);
  assert.strictEqual(d.jogos.length, 0);
});

test('sessões: duração, meia-noite, validações e comentário limpo', () => {
  const { api } = ambiente();
  const j = api.salvarJogo({ nome: 'Elden Ring', plataformas: ['PS5'], status: 'Jogando' }).jogos[0];
  let d = api.salvarSessao({ jogo_id: j.id, data: '2026-12-20', inicio: '23:00', fim: '01:30',
    comentario: '<strong>Boss</strong><script>x()</script><a href="javascript:alert(1)" onclick="y()">l</a>' });
  assert.strictEqual(d.sessoes[0].duracao_min, 150);
  assert.strictEqual(d.sessoes[0].comentario, '<strong>Boss</strong><a href="#alert(1)">l</a>');
  assert.throws(() => api.salvarSessao({ jogo_id: j.id, data: '2026-12-20', inicio: '10:00', fim: '10:00' }), /diferente/);
  assert.throws(() => api.salvarSessao({ jogo_id: j.id, data: '20/12/2026', inicio: '10:00', fim: '11:00' }), /data válida/);
  assert.throws(() => api.salvarSessao({ jogo_id: j.id, data: '2026-12-20', inicio: '25:00', fim: '11:00' }), /início/);
  assert.throws(() => api.salvarSessao({ jogo_id: 'nao-existe', data: '2026-12-20', inicio: '10:00', fim: '11:00' }), /jogo válido/);
  d = api.salvarSessao({ id: d.sessoes[0].id, jogo_id: j.id, data: '2026-12-20', inicio: '20:00', fim: '21:15' });
  assert.strictEqual(d.sessoes.length, 1);
  assert.strictEqual(d.sessoes[0].duracao_min, 75);
});

test('reviews: nota ponderada, várias por jogo e validações', () => {
  const { api } = ambiente();
  const j = api.salvarJogo({ nome: 'Hades', plataformas: ['PS5'], status: 'Zerado' }).jogos[0];
  let d = api.salvarReview(notasValidas(j.id));
  // (9,5·30 + 8·20 + 10·15 + 9·15 + 6·10 + 10·10) / 100 = 8,9
  assert.strictEqual(d.reviews[0].nota_final, 8.9);
  d = api.salvarReview(Object.assign(notasValidas(j.id), { fator_replay: 'Não' }));
  assert.strictEqual(d.reviews.length, 2);
  assert.strictEqual(d.reviews[1].nota_final, 7.9);
  assert.throws(() => api.salvarReview(Object.assign(notasValidas(j.id), { historia: '7.3' })), /meio em meio/);
  assert.throws(() => api.salvarReview(Object.assign(notasValidas(j.id), { historia: '0' })), /0,5 a 10/);
  assert.throws(() => api.salvarReview(Object.assign(notasValidas(j.id), { historia: '' })), /Dê uma nota/);
  assert.throws(() => api.salvarReview(Object.assign(notasValidas(j.id), { fator_replay: '' })), /Sim ou Não/);
  assert.throws(() => api.salvarReview(Object.assign(notasValidas(j.id), { plataforma: '' })), /plataforma/);
});

test('pesos: recalculam as notas e são validados', () => {
  const { api } = ambiente();
  const j = api.salvarJogo({ nome: 'Hades', plataformas: ['PS5'], status: 'Zerado' }).jogos[0];
  api.salvarReview(notasValidas(j.id));
  const iguais = { jogabilidade: 1, historia: 1, direcao_arte: 1, trilha_sonora: 1, acessibilidade: 1, fator_replay: 1 };
  const d = api.salvarPesos(iguais);
  assert.strictEqual(d.reviews[0].nota_final, Math.round((9.5 + 8 + 10 + 9 + 6 + 10) / 6 * 100) / 100);
  assert.throws(() => api.salvarPesos(Object.assign({}, iguais, { historia: -1 })), /Peso inválido/);
  assert.throws(() => api.salvarPesos({ jogabilidade: 0, historia: 0, direcao_arte: 0, trilha_sonora: 0, acessibilidade: 0, fator_replay: 0 }), /maior que 0/);
});

test('imagens: exige pasta, troca e remove capa mandando a antiga para a lixeira', () => {
  const { api, drive } = ambiente();
  assert.throws(() => api.salvarJogo({ nome: 'Celeste', status: 'Jogando', imagem: img }), /pasta do Drive/);
  assert.throws(() => api.salvarAjustes({ pasta_drive_id: 'pastaQueNaoExiste' }), /Não encontrei a pasta com ID "pastaQueNaoExiste"/);
  assert.throws(() => api.salvarAjustes({ pasta_drive_id: 'abc' }), /não parece um ID/);
  let d = api.salvarAjustes({ pasta_drive_id: 'https://drive.google.com/drive/u/0/folders/pasta1234567?usp=sharing' });
  assert.deepStrictEqual({ ...d.ajustes }, { pasta_drive_id: 'pasta1234567', pasta_nome: 'Capas de jogos' });

  d = api.salvarJogo({ nome: 'Celeste', status: 'Jogando', imagem: img });
  const j = d.jogos[0];
  const primeira = j.imagem_id;
  assert.ok(drive.arquivos[primeira]);
  d = api.salvarJogo({ id: j.id, nome: 'Celeste', status: 'Zerado', imagem: img });
  const segunda = d.jogos[0].imagem_id;
  assert.notStrictEqual(segunda, primeira);
  assert.deepStrictEqual(drive.lixeira, [primeira]);
  d = api.salvarJogo({ id: j.id, nome: 'Celeste', status: 'Zerado' });
  assert.strictEqual(d.jogos[0].imagem_id, segunda, 'sem imagem nova mantém a atual');
  d = api.salvarJogo({ id: j.id, nome: 'Celeste', status: 'Zerado', remover_imagem: true });
  assert.strictEqual(d.jogos[0].imagem_id, '');
  assert.deepStrictEqual(drive.lixeira, [primeira, segunda]);
  assert.throws(() => api.salvarJogo({ nome: 'X', status: 'Zerado', imagem: { base64: 'aa', mimeType: 'image/bmp' } }), /não suportado/);
});

test('imagens: plataforma inválida não deixa arquivo órfão no Drive', () => {
  const { api, drive } = ambiente();
  api.salvarAjustes({ pasta_drive_id: 'pasta1234567' });
  assert.throws(() => api.salvarJogo({ nome: 'X', plataformas: ['Xbox'], status: 'Na fila', imagem: img }), /não cadastrada/);
  assert.strictEqual(Object.keys(drive.arquivos).length, 0);
});

test('repositório: retorna cópias (alterar o resultado não muda o cache)', () => {
  const { api, executar } = ambiente();
  api.salvarJogo({ nome: 'Hades', plataformas: ['PC'], status: 'Zerado' });
  executar("Repositorio.listar(TABELAS.jogos)[0].nome = 'Mexido'");
  assert.strictEqual(executar('Repositorio.listar(TABELAS.jogos)[0].nome'), 'Hades');
});

test('pasta do Drive: sem permissão explica como autorizar', () => {
  const { api, executar } = ambiente();
  executar("DriveApp.getFolderById = function () { throw new Error('You do not have permission to call DriveApp.getFolderById. Required permissions: https://www.googleapis.com/auth/drive'); }");
  assert.throws(() => api.salvarAjustes({ pasta_drive_id: 'pasta1234567' }), /execute a função "autorizarDrive"/);
});

test('pasta do Drive: aceita link com /u/0/, ?id= e só o ID', () => {
  const { executar } = ambiente();
  assert.strictEqual(executar("extrairIdPasta_('https://drive.google.com/drive/u/1/folders/1AbC-dEf_123?usp=drive_link')"), '1AbC-dEf_123');
  assert.strictEqual(executar("extrairIdPasta_('https://drive.google.com/open?id=1AbC-dEf_123')"), '1AbC-dEf_123');
  assert.strictEqual(executar("extrairIdPasta_('1AbC-dEf_123')"), '1AbC-dEf_123');
});
