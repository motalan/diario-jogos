# Diário de jogos

Web app pessoal em **Google Apps Script** que usa uma **planilha do Google Sheets como banco de dados** para registrar a biblioteca de jogos, as sessões de jogatina e as reviews.

## Estrutura

```
src/                      ← tudo que vai para o Apps Script
  appsscript.json         manifesto (fuso de São Paulo, acesso só do dono)

  Backend (.gs) — todos compartilham o mesmo escopo no Apps Script
  Config.gs               constantes do domínio e esquema das abas
  Repositorio.gs          única camada que lê/grava a planilha (com cache por execução)
  Util.gs                 validações, lock e funções pequenas
  Jogos.gs                biblioteca, plataformas e migração de status antigos
  Sessoes.gs              sessões de jogo
  Reviews.gs              reviews e cálculo da nota final
  Ajustes.gs              pesos e pasta do Drive
  Imagens.gs              capas no Google Drive
  Api.gs                  doGet, menu da planilha e carregarDados()

  Frontend (.html) — montado pelo Index.html com include()
  Index.html              esqueleto das páginas
  css_base.html           identidade visual (tokens, papel, tipografia, botões, campos)
  css_componentes.html    capas, gráficos, calendário, seletores, estrelas, editor
  css_paginas.html        layout de cada página e versão para celular
  js_util.html            DOM, formatação, datas e filtro de HTML
  js_estado.html          estado, chamadas ao servidor, consultas e navegação
  js_componentes.html     seletores de data/hora, estrelas, editor de texto, capas
  js_resumo.html          página Resumo
  js_biblioteca.html      página Biblioteca
  js_sessoes.html         página Sessões
  js_reviews.html         página Reviews
  js_ajustes.html         página Ajustes
  js_main.html            inicialização

testes/
  simulador.js            Apps Script em memória (planilha, Drive, lock) para o Node
  backend.test.js         testes do backend (node:test)
  preview/                o app inteiro no navegador, com o backend real sobre uma planilha simulada
```

## Como a aplicação funciona

- **Uma chamada, todos os dados.** O navegador chama `carregarDados()` ao abrir, e toda gravação (`salvarJogo`, `salvarSessao`, `salvarReview`, `salvarPesos`, `salvarAjustes` e as exclusões) devolve o mesmo pacote atualizado. A tela sempre reflete a planilha depois de cada ação.
- **Camadas no backend.** As funções públicas (`Jogos.gs`, `Sessoes.gs`...) validam a entrada e aplicam as regras. Só o `Repositorio.gs` sabe de linhas e colunas. Para mudar a forma de guardar os dados (ex.: migrar para um banco de verdade), só ele muda.
- **Cache por execução.** Cada chamada do navegador é uma execução nova no Apps Script. O repositório lê cada aba no máximo uma vez por chamada e descarta o cache ao gravar ou ao entrar num lock, para não ler dado velho.
- **Lock.** Toda gravação passa por `comLock_`, que evita duas gravações ao mesmo tempo (ex.: duas abas do navegador abertas).
- **Migrações automáticas.** Colunas novas entram sempre no final da aba e o cabeçalho é atualizado sozinho. O status antigo "Quero jogar" vira "Na fila".
- **Texto puro na planilha.** Datas e horas são gravadas como texto (`AAAA-MM-DD`, `HH:mm`), o que impede o Sheets de converter os valores sozinho.
- **Segurança dos comentários.** O HTML dos comentários é filtrado duas vezes: no navegador (`sanitizarHtml`, que mantém só negrito, itálico, sublinhado, listas e links http/https/mailto) e no servidor (`limparComentario_`).
- **Frontend em módulos.** Cada página se registra em `Paginas` com `iniciar()` (liga os eventos, uma vez) e `renderizar()` (redesenha a partir do `estado`).

## Instalar ou atualizar

### Opção 1: copiar e colar no editor do Apps Script

1. Na planilha, abra **Extensões → Apps Script**.
2. Se você usava a versão anterior, apague `Code.gs`, `App.html` e `Styles.html`. Os dados da planilha continuam compatíveis.
3. Crie cada arquivo de `src/` com o mesmo nome. Para os `.gs`, use **+ → Script**; para os `.html`, use **+ → HTML**. O editor acrescenta a extensão sozinho.
4. Em **Configurações do projeto**, marque "Mostrar arquivo de manifesto" e cole o `appsscript.json`.
5. Execute `configurarPlanilha` e depois `autorizarDrive`, uma vez cada, e aceite as permissões. A segunda libera o acesso ao Drive, necessário para as capas.
6. Vá em **Implantar → Gerenciar implantações → editar → Nova versão** (ou **Nova implantação → App da Web** na primeira vez).

### Opção 2: com o clasp (recomendado para manter no Git)

```bash
npm install -g @google/clasp
clasp login
clasp clone <ID_DO_SCRIPT> --rootDir src   # o ID está em Configurações do projeto
# copie os arquivos de src/ por cima e então:
clasp push
```

Com o clasp, o projeto pode ficar num repositório Git e cada mudança vira um commit.

## Rodar os testes e o preview

Precisa só do Node 18 ou mais novo, sem instalar dependências.

```bash
npm test                 # testes do backend
npm run preview          # gera testes/preview/preview.html com dados de exemplo
npm run preview:vazio    # o mesmo, sem dados (primeiro acesso)
npm run fluxo            # gera testes/preview/fluxo.html: abre no Chrome e testa os fluxos principais
```

O preview abre direto no navegador (duplo clique no arquivo). Ele roda o backend de verdade sobre uma planilha em memória, então cadastrar, editar e excluir funcionam como no app real. Atalhos pela URL: `preview.html#biblioteca`, `preview.html#reviews:nova-review`, `preview.html#sessoes:nova-sessao`.

## Abas da planilha

| Aba | Conteúdo |
|---|---|
| Jogos | id, nome, plataformas, possui, status, data_adicao, observacoes, imagem_id |
| Sessoes | id, jogo_id, data, inicio, fim, duracao_min, comentario |
| Reviews | id, jogo_id, data, plataforma, notas por categoria, fator_replay, comentario |
| Config | pesos de cada categoria |
| Plataformas | as plataformas que você tem (edite direto na planilha) |
| Ajustes | pasta do Drive das capas |
