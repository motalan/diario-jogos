/**
 * Util.gs — validações e funções pequenas usadas pelos serviços.
 */

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Executa fn com exclusividade (evita duas gravações ao mesmo tempo) e lê dados frescos. */
function comLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(LIMITES.esperaLockMs);
  try {
    Repositorio.esquecerCache();
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function texto_(v) {
  return String(v == null ? '' : v).trim();
}

/** Remove repetidos sem diferenciar maiúsculas, mantendo a primeira grafia. */
function unicos_(lista) {
  const vistos = {};
  return lista.filter(function (x) {
    const k = String(x).toLowerCase();
    if (!k || vistos[k]) return false;
    vistos[k] = true;
    return true;
  });
}

function hoje_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function validarData_(data) {
  if (!REGEX_DATA.test(data)) throw new Error('Informe uma data válida.');
  return data;
}

function validarHora_(hora, rotulo) {
  if (!REGEX_HORA.test(hora)) throw new Error('Informe o horário de ' + rotulo + ' no formato hh:mm.');
  return hora;
}

/** Nota de 0,5 a 10, de meio em meio ponto. */
function validarNota_(valor, rotulo) {
  if (valor === '' || valor == null) throw new Error('Dê uma nota para ' + rotulo + '.');
  const n = Number(String(valor).replace(',', '.'));
  if (!isFinite(n) || n < LIMITES.notaMin || n > LIMITES.notaMax || Math.round(n * 2) !== n * 2) {
    throw new Error(rotulo + ': a nota deve ir de 0,5 a 10, de meio em meio ponto.');
  }
  return n;
}

/** Duração em minutos. Fim menor que o início = a sessão passou da meia-noite. */
function calcularDuracao_(inicio, fim) {
  if (inicio === fim) throw new Error('O horário de fim deve ser diferente do início.');
  const minutos = function (h) { const p = h.split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  let duracao = minutos(fim) - minutos(inicio);
  if (duracao < 0) duracao += 24 * 60;
  return duracao;
}

/**
 * Comentários chegam como HTML já filtrado pelo navegador. Esta é a segunda barreira:
 * remove blocos perigosos, atributos de evento e links javascript:/data:, e limita o tamanho.
 */
function limparComentario_(html) {
  const limpo = texto_(html)
    .replace(/<(script|style|iframe|object|embed|template)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href\s*=\s*["']?)\s*(javascript|data|vbscript):/gi, '$1#');
  if (limpo.length > LIMITES.comentarioMaxCaracteres) {
    throw new Error('O comentário está muito longo (máximo de 20.000 caracteres).');
  }
  return limpo;
}
