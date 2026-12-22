/* Dados de exemplo para o preview, gravados pelo próprio backend. */
(function () {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.insertSheet('Plataformas').dados = [['nome'], ['PC'], ['PS5'], ['Nintendo Switch']];
  salvarAjustes({ pasta_drive_id: 'pasta-exemplo' });
  const img = { base64: btoa('x'), mimeType: 'image/jpeg' };
  const jogos = [
    ['Elden Ring', ['PS5', 'PC'], 'Sim', 'Jogando', 'Build de destreza, faltam 3 chefes', true],
    ['Hades', ['PC', 'Nintendo Switch'], 'Sim', 'Platinado', '', true],
    ['Hollow Knight', ['PC'], 'Sim', 'Zerado', 'Falta o Panteão', true],
    ['Celeste', ['Nintendo Switch'], 'Sim', 'Zerado', '', true],
    ['Balatro', ['PC', 'Nintendo Switch'], 'Sim', 'Jogando', 'Só mais uma partida...', true],
    ['Stardew Valley', ['Nintendo Switch', 'PC'], 'Sim', 'Abandonado', 'Parei no inverno do ano 2', true],
    ["Baldur's Gate 3", ['PC'], 'Sim', 'Na fila', '', true],
    ['Final Fantasy VII Rebirth', ['PS5'], 'Não', 'Na fila', 'Esperar promoção', false],
    ['Outer Wilds', ['PC'], 'Sim', 'Zerado', '', true]
  ];
  const ids = {};
  jogos.forEach(([nome, plataformas, possui, status, observacoes, capa]) => {
    const d = salvarJogo({ nome, plataformas, possui, status, observacoes, imagem: capa ? img : null });
    ids[nome] = d.jogos.find(j => j.nome === nome).id;
  });

  // Sessões ao longo do ano (determinístico): cada jogo tem uma "temporada"
  let semente = 11;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  const pad = x => String(x).padStart(2, '0');
  const ano = new Date().getFullYear();
  const temporadas = [
    ['Stardew Valley', 0, 2], ['Celeste', 2, 3], ['Hades', 3, 6], ['Hollow Knight', 6, 8],
    ['Outer Wilds', 8, 9], ['Balatro', 9, 12], ['Elden Ring', 10, 12]
  ];
  const hoje = new Date();
  for (let dia = new Date(ano, 0, 1); dia <= hoje; dia.setDate(dia.getDate() + 1)) {
    const fds = dia.getDay() === 0 || dia.getDay() === 6;
    if (rnd() > (fds ? 0.45 : 0.18)) continue;
    const candidatos = temporadas.filter(([, ini, fim]) => dia.getMonth() >= ini && dia.getMonth() < fim);
    if (!candidatos.length) continue;
    const [nome] = candidatos[Math.floor(rnd() * candidatos.length)];
    const inicioMin = (fds ? 14 : 19) * 60 + Math.floor(rnd() * 8) * 15;
    const duracao = 40 + Math.floor(rnd() * (fds ? 16 : 9)) * 15;
    const fimMin = (inicioMin + duracao) % 1440;
    const h = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    const comentario = nome === 'Elden Ring' && dia.getDate() === 14
      ? 'Derrotei o <strong>Morgott</strong>! Próximo passo:<ul><li>Montanha dos Gigantes</li></ul>' : '';
    salvarSessao({ jogo_id: ids[nome], data: `${ano}-${pad(dia.getMonth() + 1)}-${pad(dia.getDate())}`, inicio: h(inicioMin), fim: h(fimMin), comentario });
  }

  const review = (nome, plataforma, data, notas, replay, comentario) => salvarReview({
    jogo_id: ids[nome], data: `${ano}-${data}`, plataforma, comentario, fator_replay: replay,
    jogabilidade: notas[0], historia: notas[1], direcao_arte: notas[2], trilha_sonora: notas[3], acessibilidade: notas[4]
  });
  review('Outer Wilds', 'PC', '09-28', [9.5, 10, 9.5, 10, 8], 'Não', 'Um dos melhores jogos que já joguei. A <strong>curiosidade</strong> é a única mecânica de progressão.');
  review('Hades', 'PC', '05-20', [10, 8.5, 9.5, 10, 8], 'Sim', '');
  review('Hades', 'Nintendo Switch', '06-25', [9.5, 8.5, 9.5, 10, 8.5], 'Sim', 'Platinei no Switch. Combina demais com o portátil.');
  review('Celeste', 'Nintendo Switch', '03-30', [9.5, 8, 9, 10, 10], 'Sim', 'O modo assistido é exemplo de acessibilidade.');
  review('Hollow Knight', 'PC', '08-30', [9.5, 8, 10, 9.5, 6.5], 'Sim', '');
})();
