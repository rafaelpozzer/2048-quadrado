// Ponto de entrada: liga a lógica, a interface, os controles e o armazenamento.
//
// Fluxo de uma jogada:
//   tecla → handleDirection → applyMove (lógica pura) → novo estado → render()
// O estado só muda aqui, e a tela é sempre redesenhada a partir dele.

import './styles/variables.css';
import './styles/themes.css';
import './styles/main.css';

import { applyMove, continuePlaying, isWinScreen, newGame } from './logic/game.js';
import { createRng, randomSeed } from './logic/random.js';
import { createBoard } from './ui/board.js';
import { createHud } from './ui/hud.js';
import { createOverlay } from './ui/overlay.js';
import { DEFAULT_THEME, applyTheme, followSystemMode, isValidTheme, setupThemeSelect } from './ui/theme.js';
import { listenKeyboard } from './input/keyboard.js';
import { loadBestScore, loadTheme, saveBestScore, saveTheme } from './storage/storage.js';

// ------------------------------- Tema -------------------------------
const savedTheme = loadTheme();
const initialTheme = isValidTheme(savedTheme) ? savedTheme : DEFAULT_THEME;
applyTheme(initialTheme);
followSystemMode();
setupThemeSelect(document.getElementById('theme-select'), initialTheme, (themeId) => {
  applyTheme(themeId);
  saveTheme(themeId);
});

// ----------------------------- Interface -----------------------------
const rng = createRng(randomSeed());

const hud = createHud({
  score: document.getElementById('score'),
  best: document.getElementById('best'),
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

let state = newGame(rng).state;
let bestScore = loadBestScore();

const board = createBoard(
  {
    board: document.getElementById('board'),
    cells: document.getElementById('cells'),
    tiles: document.getElementById('tiles'),
  },
  state.size,
);

// ------------------------------ Ações ------------------------------
function startNewGame() {
  state = newGame(rng).state;
  render();
  hud.announce('Novo jogo iniciado.');
}

function handleDirection(direction) {
  const result = applyMove(state, direction, rng);
  if (!result.changed) return; // movimento inválido: nada acontece

  state = result.state;
  updateBestScore();
  render();

  if (isWinScreen(state)) hud.announce(`Você chegou a 2048! Pontuação: ${state.score}.`);
  else if (state.over) hud.announce(`Fim de jogo. Pontuação final: ${state.score}.`);
}

function handleContinue() {
  state = continuePlaying(state);
  render();
}

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(bestScore);
  }
}

// ------------------------------ Desenho ------------------------------
function render() {
  board.render(state.grid);
  hud.setScore(state.score);
  hud.setBest(bestScore);

  if (isWinScreen(state)) overlay.showWin();
  else if (state.over) overlay.showGameOver();
  else overlay.hide();
}

document.getElementById('new-game').addEventListener('click', startNewGame);
listenKeyboard(handleDirection);
render();
