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

import { applyMove, canUndo, continuePlaying, isWinScreen, newGame, undo } from './logic/game.js';
import { createRng, randomSeed } from './logic/random.js';
import { createBoard } from './ui/board.js';
import { createHud } from './ui/hud.js';
import { createOverlay } from './ui/overlay.js';
import { SLIDE_MS } from './ui/motion.js';
import { DEFAULT_THEME, applyTheme, isValidTheme, setupModeToggle, setupThemeSelect } from './ui/theme.js';
import { listenKeyboard } from './input/keyboard.js';
import { listenSwipe } from './input/touch.js';
import {
  loadBestScore,
  loadGame,
  loadModePreference,
  loadTheme,
  saveBestScore,
  saveGame,
  saveModePreference,
  saveTheme,
} from './storage/storage.js';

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

// Retoma a partida salva; se não houver (ou estiver inválida), começa outra.
let state = loadGame() ?? newGame(rng).state;
saveGame(state); // assim recarregar antes da 1ª jogada mantém as mesmas peças
// O recorde nunca pode ser menor que a pontuação da partida retomada.
let bestScore = Math.max(loadBestScore(), state.score);

const board = createBoard(
  { board: boardElement, cells: document.getElementById('cells'), tiles: document.getElementById('tiles') },
  state.size,
);

// Timer que mostra a tela de vitória/derrota depois que as peças param.
let overlayTimer = null;

// ------------------------------ Ações ------------------------------
function startNewGame() {
  const { state: fresh, spawned } = newGame(rng);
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

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(bestScore);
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

document.getElementById('new-game').addEventListener('click', startNewGame);
document.getElementById('undo').addEventListener('click', handleUndo);
listenKeyboard({ onDirection: handleDirection, onUndo: handleUndo });
listenSwipe(boardElement, handleDirection);

board.render(state.grid);
refreshHud();
refreshOverlay();
