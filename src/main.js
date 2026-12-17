// Ponto de entrada: liga a lógica, a interface, os controles e o armazenamento.
//
// Fluxo de uma jogada:
//   tecla/swipe → handleDirection → applyMove (lógica pura) → novo estado
//   → salva → anima → atualiza HUD e telas
// O estado só muda aqui, e é atualizado ANTES da animação. Por isso apertar
// teclas rápido nunca deixa o jogo inconsistente: a animação só "encena".
//
// Modos de jogo (ver src/logic/modes.js):
//   classic  jogo livre, grade 3×3 a 6×6, com desfazer
//   daily    desafio diário: mesma seed para todos no dia, 4×4, uma tentativa
//   timed    contra o tempo: 3 minutos, 4×4; o relógio começa na 1ª jogada
// Cada modo (e cada tamanho do clássico) é uma "vaga" (slot) com seu próprio
// jogo salvo, recorde e estatísticas.

import './styles/variables.css';
import './styles/themes.css';
import './styles/main.css';

import {
  SUPPORTED_SIZES,
  applyMove,
  canPlay,
  canUndo,
  continuePlaying,
  createGameId,
  endByTime,
  isWinScreen,
  newGame,
  undo,
} from './logic/game.js';
import {
  COMPETITIVE_SIZE,
  TIMED_DURATION_MS,
  dailyShareText,
  dateKey,
  isValidDateKey,
  isValidRemainingTime,
  seedFromDateKey,
} from './logic/modes.js';
import { maxTile, recordGame, updateBestTile } from './logic/stats.js';
import { createRng, randomSeed } from './logic/random.js';
import { createBoard } from './ui/board.js';
import { createCountdown } from './ui/countdown.js';
import { createHud } from './ui/hud.js';
import { createModeTabs } from './ui/modeTabs.js';
import { createOverlay } from './ui/overlay.js';
import { createStatsPanel } from './ui/statsPanel.js';
import { registerServiceWorker, setupInstallButton } from './pwa.js';
import { SLIDE_MS } from './ui/motion.js';
import { DEFAULT_THEME, applyTheme, isValidTheme, setupModeToggle, setupThemeSelect } from './ui/theme.js';
import { listenKeyboard } from './input/keyboard.js';
import { listenSwipe } from './input/touch.js';
import {
  loadBestScore,
  loadGame,
  loadGameMode,
  loadGridSize,
  loadModePreference,
  loadStats,
  loadTheme,
  migrateOldSaves,
  saveBestScore,
  saveGame,
  saveGameMode,
  saveGridSize,
  saveModePreference,
  saveStats,
  saveTheme,
} from './storage/storage.js';

migrateOldSaves();

// --------------------------- Tema e modo de cor ---------------------------
const savedTheme = loadTheme();
const initialTheme = isValidTheme(savedTheme) ? savedTheme : DEFAULT_THEME;
applyTheme(initialTheme);
setupThemeSelect(document.getElementById('theme-select'), initialTheme, (themeId) => {
  applyTheme(themeId);
  saveTheme(themeId);
});
setupModeToggle(document.getElementById('mode-toggle'), loadModePreference(), saveModePreference);

// ----------------------------- Interface -----------------------------
const boardElement = document.getElementById('board');
const sizeSelect = document.getElementById('size-select');
const modeDescription = document.getElementById('mode-description');
const undoHint = document.getElementById('undo-hint');

const hud = createHud({
  score: document.getElementById('score'),
  best: document.getElementById('best'),
  time: document.getElementById('time'),
  undoButton: document.getElementById('undo'),
  newGameButton: document.getElementById('new-game'),
  announcer: document.getElementById('announcer'),
});

const overlay = createOverlay({
  overlay: document.getElementById('overlay'),
  title: document.getElementById('overlay-title'),
  text: document.getElementById('overlay-text'),
  actions: document.getElementById('overlay-actions'),
});

const countdown = createCountdown({
  onTick: (ms) => hud.setTime(ms),
  onEnd: handleTimeUp,
});

const modeTabs = createModeTabs(document.getElementById('mode-tabs'), handleModeChange);

// ------------------------------ Estado ------------------------------
let gameMode; // 'classic' | 'daily' | 'timed'
let classicSize = loadGridSize(); // tamanho escolhido no clássico
let slot; // vaga atual: '3'...'6', 'daily' ou 'timed'
let rng; // gerador de peças da partida atual
let dailyDate; // data do desafio carregado ("AAAA-MM-DD")
let state; // partida atual
let bestScore; // recorde da vaga atual
let stats; // estatísticas da vaga atual

const board = createBoard(
  { board: boardElement, cells: document.getElementById('cells'), tiles: document.getElementById('tiles') },
  classicSize,
);

// Timer que mostra a tela de vitória/derrota depois que as peças param.
let overlayTimer = null;

/** Dados extras salvos junto com a partida, conforme o modo. */
function modeExtras() {
  if (gameMode === 'daily') return { date: dailyDate, rngCalls: rng.calls };
  if (gameMode === 'timed') return { remainingMs: Math.round(countdown.remaining) };
  return {};
}

function save() {
  saveGame(slot, state, modeExtras());
}

/** Conta a partida atual nas estatísticas (seguro chamar mais de uma vez). */
function recordCurrentGame() {
  stats = recordGame(stats, { id: state.id, score: state.score, won: state.won });
  saveStats(slot, stats);
}

/**
 * Carrega um modo: retoma a partida salva dele ou começa outra.
 * Não desenha nada; quem chama faz isso depois.
 */
function loadMode(mode) {
  countdown.pause();
  gameMode = mode;
  const size = mode === 'classic' ? classicSize : COMPETITIVE_SIZE;
  slot = mode === 'classic' ? String(size) : mode;
  stats = loadStats(slot);
  const saved = loadGame(slot, size);

  if (mode === 'daily') {
    loadDaily(saved);
  } else {
    rng = createRng(randomSeed());
    state = saved?.state ?? newGame(rng, size).state;
    if (mode === 'timed') {
      const remaining = isValidRemainingTime(saved?.remainingMs) ? saved.remainingMs : TIMED_DURATION_MS;
      countdown.set(saved ? remaining : TIMED_DURATION_MS);
    }
  }

  // Jogos salvos antes das estatísticas não têm id: ganham um agora.
  if (!state.id) state = { ...state, id: createGameId(createRng(randomSeed())) };
  save(); // assim recarregar antes da 1ª jogada mantém as mesmas peças
  // O recorde nunca pode ser menor que a pontuação da partida retomada.
  bestScore = Math.max(loadBestScore(slot), state.score);
  stats = updateBestTile(stats, maxTile(state.grid));
}

/**
 * Desafio diário: se a partida salva é de hoje, continua dela (e o gerador
 * continua da mesma posição da sequência). Se é de outro dia, começa o de hoje.
 */
function loadDaily(saved) {
  const today = dateKey(new Date());
  dailyDate = today;
  const seed = seedFromDateKey(today);

  const isToday = saved && isValidDateKey(saved.date) && saved.date === today;
  if (isToday && Number.isInteger(saved.rngCalls) && saved.rngCalls >= 0) {
    state = saved.state;
    rng = createRng(seed, saved.rngCalls);
    return;
  }
  // O desafio de um dia anterior ficou pela metade: conta como partida jogada.
  if (saved && saved.state.score > 0) {
    stats = recordGame(stats, { id: saved.state.id, score: saved.state.score, won: saved.state.won });
    saveStats(slot, stats);
  }
  rng = createRng(seed);
  state = newGame(rng, COMPETITIVE_SIZE).state;
}

// ------------------------------ Ações ------------------------------
function startNewGame() {
  if (gameMode === 'daily') return; // uma tentativa por dia
  // A partida abandonada conta se o jogador chegou a fazer pontos nela.
  if (state.score > 0) recordCurrentGame();
  const { state: fresh, spawned } = newGame(rng, state.size);
  state = fresh;
  if (gameMode === 'timed') countdown.set(TIMED_DURATION_MS);
  save();
  board.render(state.grid, { spawned }); // as 2 peças iniciais "surgem"
  refreshHud();
  refreshOverlay();
  hud.announce('Novo jogo iniciado.');
}

function handleDirection(direction) {
  const result = applyMove(state, direction, rng);
  if (!result.changed) return; // movimento inválido: nada acontece

  state = result.state;
  // Contra o tempo: o relógio começa (ou volta a correr) na jogada.
  if (gameMode === 'timed') {
    if (canPlay(state)) countdown.start();
    else countdown.pause(); // vitória ou sem jogadas: relógio para
  }
  updateBestScore();
  save();

  stats = updateBestTile(stats, maxTile(state.grid));
  if (state.over) recordCurrentGame(); // a partida terminou
  else saveStats(slot, stats);

  board.animateMove(result, state.grid);
  hud.showScoreGain(result.points);
  refreshHud();

  // Espera as peças pararem antes de cobrir o tabuleiro com a tela de fim.
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(refreshOverlay, SLIDE_MS);

  // Só a última mensagem é lida; as de fim de jogo têm prioridade.
  if (isWinScreen(state)) hud.announce(`Você chegou a 2048! Pontuação: ${state.score}.`);
  else if (state.over) hud.announce(`Fim de jogo. Pontuação final: ${state.score}.`);
  else if (result.points > 0) hud.announce(`Mais ${result.points}. Pontuação: ${state.score}.`);
}

/** O relógio do modo Contra o tempo chegou a zero. */
function handleTimeUp() {
  if (gameMode !== 'timed' || state.over) return;
  state = endByTime(state);
  save();
  recordCurrentGame();
  refreshHud();
  refreshOverlay();
  hud.announce(`Tempo esgotado! Pontuação final: ${state.score}.`);
}

function handleUndo() {
  if (gameMode !== 'classic' || !canUndo(state)) return;
  state = undo(state);
  save();
  board.render(state.grid);
  refreshHud();
  refreshOverlay();
  hud.announce(`Jogada desfeita. Pontuação: ${state.score}.`);
}

function handleContinue() {
  state = continuePlaying(state);
  save();
  refreshOverlay();
}

/** Troca o tamanho da grade (só no clássico). A partida anterior fica salva. */
function handleSizeChange(size) {
  if (size === classicSize) return;
  classicSize = size;
  saveGridSize(size);
  showMode('classic');
  hud.announce(`Grade ${size} por ${size}. Pontuação: ${state.score}.`);
}

function handleModeChange(mode) {
  if (mode === gameMode) return;
  save(); // guarda o tempo que faltava, se for o contra o tempo
  saveGameMode(mode);
  showMode(mode);
  hud.announce(`${modeLabel()}. Pontuação: ${state.score}.`);
}

/** Carrega um modo e desenha tudo de novo. */
function showMode(mode) {
  loadMode(mode);
  board.setSize(state.size);
  board.render(state.grid);
  refreshModeUi();
  refreshHud();
  refreshOverlay();
}

async function shareDailyResult() {
  const text = dailyShareText(dailyDate, state.score, maxTile(state.grid));
  const back = [{ label: 'Voltar', onClick: () => refreshOverlay(true) }];

  // Celular: abre o menu de compartilhar do sistema.
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // o jogador desistiu
    }
  }
  // Computador: copia para a área de transferência.
  try {
    await navigator.clipboard.writeText(text);
    hud.announce('Resultado copiado.');
    overlay.show('shared', { title: 'Resultado copiado!', text: 'Cole numa conversa para desafiar alguém.', buttons: back });
  } catch {
    // Cópia bloqueada pelo navegador: mostra o texto para copiar à mão.
    overlay.show('shared', { title: 'Seu resultado', text, buttons: back });
  }
}

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(slot, bestScore);
  }
}

// ------------------------------ Desenho ------------------------------
function modeLabel() {
  if (gameMode === 'daily') return 'Desafio diário';
  if (gameMode === 'timed') return 'Contra o tempo';
  return `Clássico ${state.size}×${state.size}`;
}

/** Mostra só os controles que fazem sentido no modo atual. */
function refreshModeUi() {
  const classic = gameMode === 'classic';
  modeTabs.select(gameMode);
  sizeSelect.closest('.picker').hidden = !classic;
  undoHint.hidden = !classic;
  hud.setTimeVisible(gameMode === 'timed');

  if (gameMode === 'daily') {
    const [, month, day] = dailyDate.split('-');
    modeDescription.textContent = `Desafio de ${day}/${month}: as mesmas peças para todo mundo. Uma tentativa, sem desfazer.`;
  } else if (gameMode === 'timed') {
    modeDescription.textContent = 'Faça o máximo de pontos em 3 minutos. O relógio começa na 1ª jogada.';
  } else {
    modeDescription.textContent = 'Jogo livre: escolha o tamanho da grade e desfaça quando quiser.';
  }
}

function refreshHud() {
  hud.setScore(state.score);
  hud.setBest(bestScore);
  hud.setUndo({ visible: gameMode === 'classic', enabled: gameMode === 'classic' && canUndo(state) });
  hud.setNewGameEnabled(gameMode !== 'daily');
}

/**
 * Mostra ou esconde as telas de acordo com o estado ATUAL.
 * @param force refaz a tela mesmo que seja a mesma (ex.: voltar de "copiado")
 */
function refreshOverlay(force = false) {
  clearTimeout(overlayTimer);
  if (force) overlay.hide();
  const key = `${slot}:${state.id}`;
  const points = `${state.score.toLocaleString('pt-BR')} pontos.`;

  if (isWinScreen(state)) {
    const buttons = [{ label: 'Continuar jogando', onClick: handleContinue }];
    if (gameMode !== 'daily') buttons.push({ label: 'Novo jogo', onClick: startNewGame });
    overlay.show(`${key}:win`, { title: 'Você chegou a 2048!', buttons });
  } else if (state.over && gameMode === 'daily') {
    overlay.show(`${key}:daily-over`, {
      title: 'Desafio concluído!',
      text: `Você fez ${points} Volte amanhã para um tabuleiro novo.`,
      buttons: [
        { label: 'Compartilhar resultado', onClick: shareDailyResult },
        { label: 'Jogar o Clássico', onClick: () => handleModeChange('classic') },
      ],
    });
  } else if (state.over && gameMode === 'timed') {
    overlay.show(`${key}:timed-over`, {
      title: state.timeUp ? 'Tempo esgotado!' : 'Sem jogadas!',
      text: `Você fez ${points}`,
      buttons: [{ label: 'Jogar de novo', onClick: startNewGame }],
    });
  } else if (state.over) {
    overlay.show(`${key}:over`, {
      title: 'Fim de jogo',
      buttons: [{ label: 'Novo jogo', onClick: startNewGame }],
    });
  } else {
    overlay.hide();
  }
}

/** Preenche o <select> de tamanhos ("3×3", "4×4", ...). */
function setupSizeSelect(select, currentSize, onChange) {
  select.replaceChildren(
    ...SUPPORTED_SIZES.map((size) => {
      const option = document.createElement('option');
      option.value = String(size);
      option.textContent = `${size}×${size}`;
      return option;
    }),
  );
  select.value = String(currentSize);
  select.addEventListener('change', () => onChange(Number(select.value)));
}

// ------------------------------ Início ------------------------------
setupSizeSelect(sizeSelect, classicSize, handleSizeChange);

createStatsPanel(
  {
    dialog: document.getElementById('stats-dialog'),
    openButton: document.getElementById('stats-open'),
    title: document.getElementById('stats-title'),
  },
  () => ({ label: modeLabel(), stats, bestScore }),
);

registerServiceWorker();
setupInstallButton(document.getElementById('install'));

document.getElementById('new-game').addEventListener('click', startNewGame);
document.getElementById('undo').addEventListener('click', handleUndo);
listenKeyboard({ onDirection: handleDirection, onUndo: handleUndo });
listenSwipe(boardElement, handleDirection);

// Aba escondida (trocou de app, minimizou): o relógio pausa e o tempo que
// falta é salvo. Ele volta a correr na próxima jogada.
// Ao voltar, se o dia virou, o desafio diário passa para o de hoje.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    countdown.pause();
    save();
  } else if (gameMode === 'daily' && dailyDate !== dateKey(new Date())) {
    showMode('daily');
  }
});

showMode(loadGameMode());
