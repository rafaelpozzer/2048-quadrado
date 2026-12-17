# 2048²

Jogo de quebra-cabeça numérico: deslize as peças numa grade 4×4, junte
números iguais e tente chegar a **2048**. Funciona no navegador do
computador (teclado) e do celular (toque).

Feito com **Vite + JavaScript puro** (sem framework) e testado com **Vitest**.

---

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) (versão LTS).

```powershell
npm install        # baixa o Vite e o Vitest (só na primeira vez)
npm run dev        # abre o jogo em http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (recarrega sozinho ao salvar arquivos) |
| `npm test` | Roda todos os testes uma vez |
| `npm run test:watch` | Roda os testes de novo a cada mudança |
| `npm run build` | Gera a versão final em `dist/` |
| `npm run preview` | Abre a versão de `dist/` para conferir |
| `npm run icons` | Gera de novo os ícones PNG do app (`public/icons/`) |

**Testar no celular:** com o celular na mesma rede Wi-Fi, rode
`npm run dev -- --host` e abra no celular o endereço "Network" que aparece.

**Instalar como app / jogar offline (PWA):** funciona na versão final.
Rode `npm run build` e `npm run preview` (ou publique a pasta `dist/` em
qualquer hospedagem com HTTPS). No Chrome/Edge aparece o botão
"Instalar app" abaixo do tabuleiro (ou o ícone de instalar na barra de
endereço); no Android, "Adicionar à tela inicial"; no iPhone, Compartilhar →
"Adicionar à Tela de Início". Depois da primeira visita, o jogo abre sem
internet. No `npm run dev` o modo offline fica desligado de propósito.

**Publicar na internet (GitHub Pages):** o arquivo
`.github/workflows/deploy.yml` publica o jogo sozinho a cada `git push`
para a branch `main`. Ele roda os testes, faz o build e publica `dist/`
(se um teste falhar, nada é publicado). Na primeira vez, ative em
Settings → Pages → Source: **GitHub Actions**. O endereço fica
`https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`, e o andamento
aparece na aba **Actions** do repositório.

**Ver todos os temas lado a lado:** com o `npm run dev` rodando, abra
`http://localhost:5173/temas.html`.

---

## Como jogar

O jogo tem telas, como um app:

- **Início:** botões **Jogar**, **Como jogar**, **Rankings** e **Configurações**.
- **Como jogar:** um tabuleiro de exemplo se joga sozinho, passo a passo,
  explicando o objetivo e as regras (deslizar, juntar, peça nova, juntar
  só uma vez, vencer e perder). Dá para pausar e ir passo a passo.
- **Jogar:** escolha o tamanho do **Clássico** (3×3, 4×4, 5×5 ou 6×6) ou um
  dos desafios. O tamanho fica fixo durante a partida; para trocar, volte
  ao menu. Cada tamanho guarda sua própria partida ("Continuar · N pts").
- **Desafio diário:** a tela mostra a meta de hoje, a sequência de dias e
  um **calendário** com os dias em que você completou (destacado) ou só
  tentou (riscado) o desafio. Todo mundo recebe **as mesmas peças** no
  mesmo dia, com uma tentativa só (sem desfazer e sem novo jogo).
  - **Completar** = formar a peça-meta. Depois dá para continuar jogando
    para fazer mais pontos.
  - **A meta se adapta:** começa em 256 e dobra a cada 3 desafios
    completados (512, 1024, 2048, 4096...), até a maior peça que cabe na
    grade (131.072 no 4×4). Falhar 3 desafios seguidos desce um degrau,
    então nunca fica impossível. Dias sem jogar não contam.
  - No fim, "Compartilhar resultado" manda (ou copia) o resultado.
- **3 minutos:** faça o máximo de pontos antes do tempo acabar (4×4, sem
  desfazer). O relógio começa na 1ª jogada e pausa se você sair da tela do
  jogo ou do app.
- **Rankings:** abas Clássico (por tamanho), Diário e 3 minutos, com os
  seus **10 melhores** resultados (salvos neste aparelho):
  - melhores pontuações;
  - **mais rápido até 2048** (Clássico) e **até a meta** (Diário): conta só
    o tempo jogando;
  - dias seguidos, melhor sequência e desafios completados;
  - partidas, média de pontos e maior peça.
- **Configurações:** tema (Neon, Pastel ou Terroso) e modo Automático
  (segue o sistema), Claro ou Escuro.

**Controles:** setas do teclado, **W A S D**, ou deslizar o dedo no
tabuleiro. No Clássico, **Ctrl+Z** ou o botão "Desfazer" volta 1 jogada.

**Pausa:** botão "Pausar" (ou **Esc** / **P**). O tempo para, o tabuleiro
fica coberto e aparecem **Continuar**, **Reiniciar** e **Sair**. No
desafio diário não há "Reiniciar" (é uma tentativa por dia). Sair do app no
meio de uma partida também pausa.
O botão "voltar" do celular volta para a tela anterior.

Uma partida conta nas estatísticas e no ranking quando termina, ou quando
você começa outra depois de ter feito pontos nela. Tudo fica salvo no
navegador: fechar e abrir a página continua de onde parou.

---

## Estrutura de pastas

```
index.html            página do jogo
temas.html            pré-visualização de todos os temas (referência)
public/               arquivos copiados como estão para o build
  favicon.svg           ícone da aba
  manifest.webmanifest  dados do app instalável (nome, cores, ícones)
  sw.js                 service worker: guarda os arquivos para jogar offline
  icons/                ícones PNG do app (gerados por scripts/make-icons.mjs)
scripts/
  make-icons.mjs      desenha os ícones PNG sem bibliotecas (npm run icons)
src/
  main.js             liga tudo: estado do jogo, controles, tela, salvamento
  pwa.js              registra o service worker e o botão "Instalar app"
  logic/              REGRAS DO JOGO — funções puras, sem DOM, 100% testáveis
    random.js           gerador aleatório com "seed" (testes determinísticos)
    grid.js             grade: criar, células vazias, comparar, há movimentos?
    move.js             deslizar e fundir (slideLine) nas 4 direções (move)
    spawn.js            nascimento de peça nova (2 ou 4)
    game.js             partida: novo jogo, jogada, vitória, derrota, desfazer
    validate.js         confere se um jogo salvo é válido antes de carregar
    stats.js            estatísticas: registrar partida, média, maior peça
    modes.js            modos: seed do dia, texto de compartilhar, relógio
    daily.js            desafio diário: meta adaptável, sequências, calendário
    rankings.js         os 10 melhores (pontos e tempos)
    tutorial.js         roteiro do "Como jogar" (passos e jogadas de exemplo)
  ui/                 TELA
    board.js            desenha o tabuleiro e anima as jogadas
    hud.js              placar, "+N", botão desfazer, anúncios p/ leitor de tela
    screens.js          troca de telas pelo endereço (#jogar, #diario, ...)
    howTo.js            tela "Como jogar" (a simulação animada)
    overlay.js          telas por cima do tabuleiro (vitória, fim, tempo)
    calendar.js         calendário do desafio diário
    rankingsView.js     tela de rankings
    countdown.js        cronômetro regressivo do modo 3 minutos
    stopwatch.js        tempo de jogo da partida (ranking de tempo)
    theme.js            tema de cores e modo claro/escuro
    motion.js           durações das animações e "reduzir movimento"
    describe.js         descrição da grade em texto (leitores de tela)
  input/              CONTROLES
    keyboard.js         setas, WASD, Ctrl+Z e Esc/P (pausa)
    touch.js            swipe (deslizar o dedo)
  storage/
    storage.js          tudo que é salvo no localStorage
  styles/
    variables.css       medidas gerais (espaçamentos, cantos, tamanho máximo)
    themes.css          CORES de cada tema
    main.css            layout, componentes e animações
tests/                testes da lógica (Vitest)
```

**A ideia central:** a lógica (`src/logic`) não sabe que existe uma tela.
Ela recebe um estado e devolve um estado novo. O `main.js` guarda o estado
atual e pede para a interface desenhá-lo. Por isso dá para testar as regras
sem abrir o navegador, e por isso as animações nunca deixam o jogo
inconsistente: o estado muda primeiro, a animação só "encena" a mudança.

---

## Onde mudar as coisas

### Cores e fontes
Tudo em **`src/styles/themes.css`**. Cada tema tem:
- `--font-display` (fonte dos números) e `--tN-bg` / `--tN-fg`
  (fundo e número da peça de valor N; `super` = peças acima de 2048);
- um bloco para o modo escuro e outro para o claro, com as cores do fundo,
  tabuleiro, botões etc.

Depois de mudar, confira em `/temas.html`. Para manter a leitura boa, o
número precisa contrastar bem com a peça (de preferência 4.5:1 ou mais).

**Criar um tema novo:** copie os três blocos de um tema em `themes.css`,
troque o nome em `[data-theme='...']`, e acrescente
`{ id: '...', name: '...' }` na lista `THEMES` em `src/ui/theme.js`.

### Regras do jogo
Constantes no topo dos arquivos de `src/logic/`:

| O quê | Onde |
|---|---|
| Valor da vitória (2048) | `WIN_VALUE` em `game.js` |
| Tamanho padrão da grade (4) | `GRID_SIZE` em `game.js` |
| Tamanhos que dá para escolher | `SUPPORTED_SIZES` em `game.js` |
| Peças no início (2) | `START_TILES` em `game.js` |
| Chance de nascer 4 (10%) | `FOUR_PROBABILITY` em `spawn.js` |
| Regra de fusão | `slideLine` em `move.js` |
| Duração do modo contra o tempo (3 min) | `TIMED_DURATION_MS` em `modes.js` |
| Grade dos modos Diário e 3 minutos (4×4) | `COMPETITIVE_SIZE` em `modes.js` |
| Meta inicial do diário e quando sobe/desce | `FIRST_TARGET`, `COMPLETIONS_TO_LEVEL_UP`, `FAILURES_TO_LEVEL_DOWN` em `daily.js` |
| Quantas marcas cada ranking guarda (10) | `RANKING_SIZE` em `rankings.js` |

Depois de mexer nas regras, rode `npm test`.

### Animações e controles
| O quê | Onde |
|---|---|
| Durações (deslizar, pop, surgir, "+N") | `src/ui/motion.js` |
| Distância mínima do swipe (30 px) | `SWIPE_MIN_DISTANCE` em `src/input/touch.js` |
| Teclas | `KEY_TO_DIRECTION` em `src/input/keyboard.js` |
| Tamanho máximo do tabuleiro, espaçamentos | `src/styles/variables.css` |

### App instalável (PWA)
- Nome, cores e ícones do app: `public/manifest.webmanifest`.
- Ícones: mude o desenho em `scripts/make-icons.mjs` e rode `npm run icons`.
- Modo offline: `public/sw.js`. Se mudar a lista de arquivos ou a forma de
  guardar, troque o `CACHE_NAME` (ex.: `-v2` → `-v3`) para o navegador
  jogar fora o cache antigo.

### Dados salvos
Ficam no `localStorage` com o prefixo `2048-quadrado:`: `game-X`, `best-X`,
`stats-X` e `rankings-X` (partida, recorde, estatísticas e rankings), onde X é o tamanho da grade
no Clássico (`3` a `6`), `daily` ou `timed`; `game-mode` (último modo),
`size` (última grade), `theme`, `mode` (claro/escuro) e `daily-history`
(dias jogados no desafio: meta, pontos, se completou e o tempo). O desafio diário
salva também a data e quantos números do gerador já foram usados, para
continuar a mesma sequência de peças depois de recarregar. Se você mudar o formato do estado do jogo, aumente
`SAVE_VERSION` em `src/storage/storage.js`: jogos salvos no formato antigo
serão descartados em vez de quebrar o jogo.

---

## Acessibilidade

- Contraste entre número e peça de pelo menos 4.5:1 em todos os temas.
- Pontos ganhos, vitória e fim de jogo são anunciados para leitores de tela
  (`aria-live`); o tabuleiro tem uma descrição em texto atualizada a cada jogada.
- Tudo funciona pelo teclado; ao trocar de tela, o foco vai para o título
  dela, e as telas de vitória/derrota focam o botão principal.
- O calendário descreve cada dia em texto (ex.: "6 de dezembro: completou
  a meta 512 em 1:06").
- Com "reduzir movimento" ligado no sistema (`prefers-reduced-motion`),
  as animações são desligadas.

---

## Regras implementadas

- Grade 4×4 (ou 3×3, 5×5, 6×6), começa com 2 peças. A vitória é ao
  formar 2048, em qualquer tamanho (no desafio diário, ao formar a meta do
  dia). Cada peça nova nasce numa célula vazia
  aleatória: 2 (90%) ou 4 (10%).
- Um movimento desliza todas as peças até onde der; peças iguais que se
  encontram viram uma só com a soma.
- Cada peça se funde no máximo uma vez por movimento; a prioridade é da peça
  mais próxima da borda para onde se move (`[2,2,2,2]` → `[4,4,0,0]`).
- Só nasce peça nova se o movimento mudou a grade.
- Cada fusão soma à pontuação o valor da peça criada.
- Ao formar 2048: tela de vitória com "Continuar jogando" e "Novo jogo".
- Derrota: grade cheia e nenhuma fusão possível.
