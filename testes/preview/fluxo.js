/* Teste de fluxo completo no navegador. Gere com:  node testes/preview/gerar.js --fluxo
   Abra testes/preview/fluxo.html no Chrome: o resultado aparece no título da aba (e no console). */
window.addEventListener('load', () => setTimeout(async () => {
  const r = [];
  const espera = (ms = 120) => new Promise(ok => setTimeout(ok, ms));
  const ok = (nome, cond, extra = '') => r.push(`${cond ? 'OK ' : 'FALHOU '} ${nome}${extra ? ' -> ' + extra : ''}`);
  const nativo = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const digitar = (el, t) => { nativo.set.call(el, t); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('blur')); };
  try {
    // 1. jogo novo
    irPara('biblioteca'); $('#bib-novo').click();
    const fj = $('#form-jogo');
    campo(fj, 'nome').value = 'Hollow Knight Silksong';
    $$('#jogo-plataformas input').find(i => i.value === 'PC').checked = true;
    campo(fj, 'status').value = 'Jogando';
    fj.requestSubmit(); await espera(300);
    const novo = estado.jogos.find(j => j.nome === 'Hollow Knight Silksong');
    ok('cria jogo', !!novo && fj.hidden && novo.plataformas === 'PC', $('#aviso').textContent);
    ok('aparece em "Jogando agora"', $('#bib-grupos').textContent.includes('Hollow Knight Silksong'));

    // 2. duplicado mostra erro
    $('#bib-novo').click(); campo(fj, 'nome').value = 'hades'; campo(fj, 'status').value = 'Na fila';
    fj.requestSubmit(); await espera(300);
    ok('erro de duplicado aparece', $('#aviso').classList.contains('erro') && /Já existe/.test($('#aviso').textContent), $('#aviso').textContent);
    $('[data-cancelar]', fj).click();

    // 3. sessão com comentário formatado
    irPara('sessoes'); $('#ses-nova').click();
    const fs = $('#form-sessao');
    campo(fs, 'jogo_id').value = novo.id;
    digitar(campo(fs, 'data'), '21122026'); digitar(campo(fs, 'inicio'), '2300'); digitar(campo(fs, 'fim'), '0115');
    ok('duração com meia-noite', /2h 15 \(passa da meia-noite\)/.test($('#sessao-duracao').textContent), $('#sessao-duracao').textContent);
    const ed = $('#editor-sessao .area-editor'); ed.focus();
    document.execCommand('insertText', false, 'Cheguei na Pharloom');
    const faixa = document.createRange(); const t = ed.firstChild.firstChild || ed.firstChild;
    faixa.setStart(t, 11); faixa.setEnd(t, 19); getSelection().removeAllRanges(); getSelection().addRange(faixa);
    $('#editor-sessao [data-cmd=bold]').click();
    fs.requestSubmit(); await espera(300);
    const sessao = estado.sessoes.find(s => s.jogo_id === novo.id);
    ok('salva sessão', !!sessao && sessao.duracao_min === 135 && sessao.data === '2026-12-21', JSON.stringify(sessao && [sessao.data, sessao.duracao_min]));
    ok('comentário com negrito', sessao && /<strong>Pharloom<\/strong>/.test(sessao.comentario), sessao && sessao.comentario);
    ok('lista mostra comentário', $('#ses-lista').innerHTML.includes('<strong>Pharloom</strong>'));
    ok('ficha fecha e limpa editor', fs.hidden && !$('#editor-sessao .area-editor').textContent);

    // 4. editar sessão
    $(`#ses-lista [data-acao=editar][data-id="${sessao.id}"]`).click();
    ok('editar traz comentário', $('#editor-sessao .area-editor').innerHTML.includes('<strong>Pharloom</strong>'));
    digitar(campo(fs, 'fim'), '0045'); fs.requestSubmit(); await espera(300);
    ok('edita sessão', estado.sessoes.find(s => s.id === sessao.id).duracao_min === 105);

    // 5. review com estrelas pelo botão Avaliar
    irPara('biblioteca');
    $(`#bib-grupos [data-acao=avaliar][data-id="${novo.id}"]`).click();
    const fr = $('#form-review');
    ok('avaliar abre review com jogo e plataforma', !fr.hidden && campo(fr, 'jogo_id').value === novo.id && campo(fr, 'plataforma').value === 'PC');
    fr.requestSubmit(); await espera(200);
    ok('review sem notas avisa', /Falta preencher/.test($('#aviso').textContent), $('#aviso').textContent);
    const grupos = $$('#review-notas .estrelas');
    grupos.forEach((g, i) => {
      const est = g.children[[8, 7, 9, 8, 6][i]]; const ret = est.getBoundingClientRect();
      est.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: ret.left + (i === 0 ? 2 : ret.width - 2) }));
    });
    fr.querySelector('input[value=Sim]').click();
    ok('meia estrela no lado esquerdo', campo(fr, 'jogabilidade').value === '8.5', campo(fr, 'jogabilidade').value);
    ok('prévia da nota', $('#review-previa').textContent !== '–', $('#review-previa').textContent);
    const previa = $('#review-previa').textContent;
    fr.requestSubmit(); await espera(300);
    const rev = estado.reviews.find(x => x.jogo_id === novo.id);
    ok('salva review', !!rev && formatarNota(rev.nota_final) === previa, rev && rev.nota_final + ' vs prévia ' + previa);
    ok('nota aparece na biblioteca', $('#bib-grupos').textContent.includes(previa));

    // 6. pesos
    irPara('ajustes');
    const fp = $('#form-pesos');
    ['jogabilidade', 'historia', 'direcao_arte', 'trilha_sonora', 'acessibilidade', 'fator_replay'].forEach(k => { campo(fp, k).value = k === 'jogabilidade' ? 50 : 10; });
    fp.dispatchEvent(new Event('input'));
    ok('soma dos pesos', $('#pesos-soma').textContent === '100', $('#pesos-soma').textContent);
    fp.requestSubmit(); await espera(300);
    const rev2 = estado.reviews.find(x => x.id === rev.id);
    ok('notas recalculadas', rev2.nota_final !== rev.nota_final, `${rev.nota_final} -> ${rev2.nota_final}`);

    // 7. resumo entre datas
    irPara('resumo'); $('#resumo-para-intervalo').click();
    $('#resumo-de').value = '2026-12-01'; $('#resumo-ate').value = '2026-12-31';
    $('#resumo-ate').dispatchEvent(new Event('input', { bubbles: true }));
    const meses = $$('#resumo-calendario .mes').length;
    ok('intervalo de dezembro', /De 01\/12\/2026 a 31\/12\/2026/.test($('#resumo-frase').textContent) && meses === 1, $('#resumo-frase').textContent.replace(/\s+/g, ' ').trim());
    $('#resumo-de').value = '2026-12-31'; $('#resumo-ate').value = '2026-12-01'; $('#resumo-ate').dispatchEvent(new Event('input', { bubbles: true }));
    ok('intervalo invertido avisa', /depois da data final/.test($('#resumo-frase').textContent));
    $('#resumo-para-ano').click();

    // 8. excluir: bloqueado com registros, permitido depois
    window.confirm = () => true;
    irPara('biblioteca');
    $(`#bib-grupos [data-acao=excluir][data-id="${novo.id}"]`).click(); await espera(300);
    ok('não exclui jogo com registros', !!estado.jogoPorId[novo.id] && /Exclua esses registros/.test($('#aviso').textContent));
    irPara('reviews'); $(`#rev-lista [data-acao=excluir][data-id="${rev.id}"]`).click(); await espera(300);
    irPara('sessoes'); $(`#ses-lista [data-acao=excluir][data-id="${sessao.id}"]`).click(); await espera(300);
    irPara('biblioteca'); $(`#bib-grupos [data-acao=excluir][data-id="${novo.id}"]`).click(); await espera(300);
    ok('exclui depois de limpar', !estado.jogoPorId[novo.id], $('#aviso').textContent);
  } catch (e) { r.push('ERRO ' + e.message + ' ' + e.stack.split('\n')[1]); }
  document.title = JSON.stringify(r);
  console.log(r.join('\n'));
}, 500));
