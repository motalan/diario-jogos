/**
 * Config.gs — constantes do domínio e definição das abas (o "esquema" do banco).
 * Mudou uma regra fixa do app? É aqui.
 */

const STATUS = ['Na fila', 'Jogando', 'Zerado', 'Platinado', 'Abandonado'];

/** Status que saíram do app e para qual status atual eles são convertidos automaticamente. */
const STATUS_MIGRADOS = { 'Quero jogar': 'Na fila' };

/** Categorias da review. O fator replay é Sim/Não: Sim = 10, Não = 0. */
const CATEGORIAS = [
  { chave: 'jogabilidade', rotulo: 'Jogabilidade' },
  { chave: 'historia', rotulo: 'História' },
  { chave: 'direcao_arte', rotulo: 'Direção de arte' },
  { chave: 'trilha_sonora', rotulo: 'Trilha sonora' },
  { chave: 'acessibilidade', rotulo: 'Acessibilidade' },
  { chave: 'fator_replay', rotulo: 'Fator replay', booleano: true }
];

const PESOS_PADRAO = {
  jogabilidade: 30,
  historia: 20,
  direcao_arte: 15,
  trilha_sonora: 15,
  acessibilidade: 10,
  fator_replay: 10
};

const LIMITES = {
  notaMin: 0.5,
  notaMax: 10,
  comentarioMaxCaracteres: 20000,
  imagemMaxBytes: 5 * 1024 * 1024,
  esperaLockMs: 10000
};

const MIME_IMAGEM = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/**
 * Esquema das abas.
 * - colunas: novas colunas entram SEMPRE no final, para não desalinhar dados já gravados.
 * - numericas: coluna -> formato numérico da célula; as demais são texto puro ('@'),
 *   o que impede o Sheets de converter datas e horas sozinho.
 * - chave: coluna usada como identificador (só nas abas com registros individuais).
 */
const TABELAS = {
  jogos: {
    nome: 'Jogos',
    chave: 'id',
    colunas: ['id', 'nome', 'plataformas', 'possui', 'status', 'data_adicao', 'observacoes', 'imagem_id'],
    numericas: {}
  },
  sessoes: {
    nome: 'Sessoes',
    chave: 'id',
    colunas: ['id', 'jogo_id', 'data', 'inicio', 'fim', 'duracao_min', 'comentario'],
    numericas: { duracao_min: '0' }
  },
  reviews: {
    nome: 'Reviews',
    chave: 'id',
    colunas: ['id', 'jogo_id', 'data', 'plataforma', 'jogabilidade', 'historia', 'direcao_arte',
      'trilha_sonora', 'acessibilidade', 'fator_replay', 'comentario'],
    numericas: { jogabilidade: '0.0', historia: '0.0', direcao_arte: '0.0', trilha_sonora: '0.0', acessibilidade: '0.0' }
  },
  config: {
    nome: 'Config',
    colunas: ['categoria', 'peso'],
    numericas: { peso: '0.##' }
  },
  plataformas: {
    nome: 'Plataformas',
    colunas: ['nome'],
    numericas: {}
  },
  ajustes: {
    nome: 'Ajustes',
    colunas: ['chave', 'valor'],
    numericas: {}
  }
};

/** Colunas de hora (HH:mm): usadas para corrigir células que alguém editou à mão na planilha. */
const COLUNAS_HORA = ['inicio', 'fim'];
