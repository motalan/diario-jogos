/**
 * Imagens.gs — capas dos jogos guardadas numa pasta do Google Drive.
 */

function salvarImagemNoDrive_(imagem, nomeJogo) {
  const pastaId = lerAjustes_().pasta_drive_id;
  if (!pastaId) throw new Error('Defina a pasta do Drive na página Ajustes antes de enviar imagens.');
  const ext = MIME_IMAGEM[imagem.mimeType];
  if (!ext) throw new Error('Formato de imagem não suportado. Use JPG, PNG, WEBP ou GIF.');

  const bytes = Utilities.base64Decode(imagem.base64);
  if (bytes.length > LIMITES.imagemMaxBytes) throw new Error('A imagem passa de 5 MB.');

  const nomeArquivo = nomeJogo.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + ' - ' + hoje_() + '.' + ext;
  const arquivo = obterPasta_(pastaId).createFile(Utilities.newBlob(bytes, imagem.mimeType, nomeArquivo));
  try {
    // Necessário para a capa aparecer dentro do app (o link não fica listado em lugar nenhum)
    arquivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    console.warn('Não foi possível compartilhar a imagem por link: ' + e);
  }
  return arquivo.getId();
}

/**
 * Rode esta função UMA VEZ pelo editor do Apps Script (selecione "autorizarDrive" e clique em Executar)
 * para o Google pedir a permissão de acesso ao Drive. Sem isso, salvar a pasta e enviar capas falha.
 */
function autorizarDrive() {
  const raiz = DriveApp.getRootFolder().getName();
  console.log('Acesso ao Drive autorizado. Pasta raiz encontrada: "' + raiz + '".');
}

function obterPasta_(pastaId) {
  if (!/^[\w-]{10,}$/.test(pastaId)) {
    throw new Error('"' + pastaId + '" não parece um ID de pasta do Drive. Cole o link da pasta (drive.google.com/drive/folders/...) ou só o código depois de "folders/".');
  }
  try {
    return DriveApp.getFolderById(pastaId);
  } catch (e) {
    const motivo = String((e && e.message) || e);
    console.error('DriveApp.getFolderById("' + pastaId + '") falhou: ' + motivo);
    if (/permiss|autoriza|authoriz|scope|escopo|access denied|acesso negado/i.test(motivo)) {
      throw new Error('O app ainda não tem permissão para usar o Google Drive. No editor do Apps Script, ' +
        'execute a função "autorizarDrive", aceite o acesso e publique uma nova versão.');
    }
    const dono = emailDono_();
    throw new Error('Não encontrei a pasta com ID "' + pastaId + '"' + (dono ? ' no Drive da conta ' + dono : '') +
      '. Confira se a pasta é dessa conta (ou foi compartilhada com ela) e se o link está completo.');
  }
}

/** E-mail da conta que executa o app (a dona do script). Vazio se não for possível descobrir. */
function emailDono_() {
  try {
    return Session.getEffectiveUser().getEmail() || '';
  } catch (e) {
    return '';
  }
}

function moverParaLixeira_(arquivoId) {
  try {
    DriveApp.getFileById(arquivoId).setTrashed(true);
  } catch (e) {
    console.warn('Não foi possível mover a imagem ' + arquivoId + ' para a lixeira: ' + e);
  }
}

function extrairIdPasta_(valor) {
  const m = valor.match(/folders\/([\w-]+)/) || valor.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : valor;
}
