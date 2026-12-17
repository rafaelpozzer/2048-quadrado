// Ponto de entrada: liga a lógica, a interface, os controles e o armazenamento.
//
// Fluxo de uma jogada:
//   tecla/swipe → handleDirection → applyMove (lógica pura) → novo estado
//   → salva → anima → atualiza HUD e telas
// O estado só muda aqui, e é atualizado ANTES da animação. Por isso apertar
// teclas rápido nunca deixa o jogo inconsistente: a animação só "encena".

import './styles/variables.css';
import './styles/themes.css';
import './styles/main.css';

import {
  SUPPORTED_SIZES,
  applyMove,
  canUndo,
  continuePlaying,
  createGameId,
  isWinScreen,
  newGame,
  undo,
} from './logic/game.js';
import { maxTile, recordGame, updateBestTile } from './logic/stats.js';
import { createRng, randomSeed } from './logic/random.js';
import { createBoard } from './ui/board.js';
import { createHud } from './ui/hud.js';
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
  loadGridSize,
  loadModePreference,
  loadStats,
  loadTheme,
  migrateOldSaves,
  saveBestScore,
  saveGame,
  saveGridSize,
  saveModePreference,
  saveStats,
  saveTheme,
} from './storage/storage.js';

migrateOldSaves();

// --------------------------- Tema e modo ---------------------------
const savedTheme = loadTheme();
const initialTheme = isValidTheme(savedTheme) ? savedTheme : DEFAULT_THEME;
applyTheme(initialTheme);
setupThemeSelect(document.getElementById('theme-select'), initialTheme, (themeId) => {
  applyTheme(themeId);
  saveTheme(themeId);
});
setupModeToggle(document.getElementById('mode-toggle'), loadModePreference(), saveModePreference);

// ----------------------------- Interface -----------------------------
const rng = createRng(randomSeed());
const boardElement = document.getElementById('board');

const hud = createHud({
  score: document.getElementById('score'),
  best: document.getElementById('best'),
  undoButton: document.getElementById('undo'),
  announcer: document.getElementById('announcer'),
});

const overlay = createOverlay(
  {
    overlay: document.getElementById('overlay'),
    title: document.getElementById('overlay-title'),
    continueButton: document.getElementById('overlay-continue'),
    newGameButton: document.getElementById('overlay-new-game'),
  },
  {
    onContinue: handleContinue,
    onNewGame: startNewGame,
  },
);

// Estado atual, recorde e estatísticas do tamanho atual (preenchidos por loadSize).
let state;
let bestScore;
let stats;

const initialSize = loadGridSize();
const board = createBoard(
  { board: boardElement, cells: document.getElementById('cells'), tiles: document.getElementById('tiles') },
  initialSize,
);

/**
 * Carrega o jogo de um tamanho de grade: retoma a partida salva daquele
 * tamanho ou, se não houver (ou estiver inválida), começa outra.
 */
function loadSize(size) {
  state = loadGame(size) ?? newGame(rng, size).state;
  // Jogos salvos antes das estatísticas não têm id: ganham um agora.
  if (!state.id) state = { ...state, id: createGameId(rng) };
  saveGame(state); // assim recarregar antes da 1ª jogada mantém as mesmas peças
  // O recorde nunca pode ser menor que a pontuação da partida retomada.
  bestScore = Math.max(loadBestScore(size), state.score);
  stats = updateBestTile(loadStats(size), maxTile(state.grid));
}

/** Conta a partida atual nas estatísticas (seguro chamar mais de uma vez). */
function recordCurrentGame() {
  stats = recordGame(stats, { id: state.id, score: state.score, won: state.won });
  saveStats(state.size, stats);
}
loadSize(initialSize);

// Timer que mostra a tela de vitória/derrota depois que as peças param.
let overlayTimer = null;

// ------------------------------ Ações ------------------------------
function startNewGame() {
  // A partida abandonada conta se o jogador chegou a fazer pontos nela.
  if (state.score > 0) recordCurrentGame();
  const { state: fresh, spawned } = newGame(rng, state.size);
  state = fresh;
  saveGame(state);
  board.render(state.grid, { spawned }); // as 2 peças iniciais "surgem"
  refreshHud();
  refreshOverlay();
  hud.announce('Novo jogo iniciado.');
}

function handleDirection(direction) {
  const result = applyMove(state, direction, rng);
  if (!result.changed) return; // movimento inválido: nada acontece

  state = result.state;
  updateBestScore();
  saveGame(state);

  stats = updateBestTile(stats, maxTile(state.grid));
  if (state.over) recordCurrentGame(); // derrota: a partida terminou
  else saveStats(state.size, stats);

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

function handleUndo() {
  if (!canUndo(state)) return;
  state = undo(state);
  saveGame(state);
  board.render(state.grid);
  refreshHud();
  refreshOverlay();
  hud.announce(`Jogada desfeita. Pontuação: ${state.score}.`);
}

function handleContinue() {
  state = continuePlaying(state);
  saveGame(state);
  refreshOverlay();
}

/** Troca o tamanho da grade. A partida do tamanho anterior fica salva. */
function handleSizeChange(size) {
  if (size === state.size) return;
  saveGridSize(size);
  loadSize(size);
  board.setSize(size);
  board.render(state.grid);
  refreshHud();
  refreshOverlay();
  hud.announce(`Grade ${size} por ${size}. Pontuação: ${state.score}.`);
}

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(state.size, bestScore);
  }
}

// ------------------------------ Desenho ------------------------------
function refreshHud() {
  hud.setScore(state.score);
  hud.setBest(bestScore);
  hud.setUndoEnabled(canUndo(state));
}

/** Mostra ou esconde as telas de acordo com o estado ATUAL. */
function refreshOverlay() {
  clearTimeout(overlayTimer);
  if (isWinScreen(state)) overlay.showWin();
  else if (state.over) overlay.showGameOver();
  else overlay.hide();
}

setupSizeSelect(document.getElementById('size-select'), state.size, handleSizeChange);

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

createStatsPanel(
  {
    dialog: document.getElementById('stats-dialog'),
    openButton: document.getElementById('stats-open'),
    title: document.getElementById('stats-title'),
  },
  () => ({ size: state.size, stats, bestScore }),
);

registerServiceWorker();
setupInstallButton(document.getElementById('install'));

document.getElementById('new-game').addEventListener('click', startNewGame);
document.getElementById('undo').addEventListener('click', handleUndo);
listenKeyboard({ onDirection: handleDirection, onUndo: handleUndo });
listenSwipe(boardElement, handleDirection);

board.render(state.grid);
refreshHud();
refreshOverlay();
