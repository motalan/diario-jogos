/* Atalhos do preview: preview.html#pagina:acao abre uma página e, opcionalmente, um formulário. */
window.addEventListener('load', () => setTimeout(() => {
  const [pagina, acao] = decodeURIComponent(location.hash.slice(1)).split(':');
  if (pagina) irPara(pagina);
  const jogo = nome => estado.jogos.find(j => j.nome === nome);
  const acoes = {
    'novo-jogo': () => Paginas.biblioteca.abrirFicha(null),
    'editar-jogo': () => Paginas.biblioteca.abrirFicha(jogo('Elden Ring')),
    'nova-sessao': () => Paginas.sessoes.abrirFicha(null),
    'calendario': () => { Paginas.sessoes.abrirFicha(null); $('#form-sessao [name=data]').focus(); },
    'horas': () => { Paginas.sessoes.abrirFicha(null); const i = $('#form-sessao [name=inicio]'); i.value = '21:30'; i.focus(); },
    'nova-review': () => {
      Paginas.reviews.abrirFicha(null, jogo('Elden Ring').id);
      const f = $('#form-review');
      [['jogabilidade', 9.5], ['historia', 8], ['direcao_arte', 10], ['trilha_sonora', 8.5]].forEach(([k, v]) => { campo(f, k).value = v; });
      Paginas.reviews.editor.definirHtml('A <strong>direção de arte</strong> é absurda.<ul><li>Mundo aberto bem pensado</li><li>Chefes difíceis, mas justos</li></ul>');
      Paginas.reviews.atualizarPrevia();
    }
  };
  if (acoes[acao]) acoes[acao]();
  if (acao !== 'calendario' && acao !== 'horas') window.scrollTo(0, 0);
}, 400));
