// Tudo que fica salvo no navegador (localStorage).
//
// O localStorage pode falhar (modo anônimo de alguns navegadores, armazenamento
// cheio, bloqueio por configuração). Nesses casos o jogo continua funcionando,
// só não salva — por isso todo acesso passa por read/write com try/catch.
//
// Cada tamanho de grade tem seu próprio jogo salvo e seu próprio recorde:
//   2048-quadrado:game-4, 2048-quadrado:best-4, 2048-quadrado:game-5, ...

import { GRID_SIZE, SUPPORTED_SIZES } from '../logic/game.js';
import { isValidState } from '../logic/validate.js';
import { createEmptyStats, isValidStats } from '../logic/stats.js';

const PREFIX = '2048-quadrado:';

const KEYS = {
  best: (size) => `${PREFIX}best-${size}`,
  game: (size) => `${PREFIX}game-${size}`,
  stats: (size) => `${PREFIX}stats-${size}`,
  size: `${PREFIX}size`,
  theme: `${PREFIX}theme`,
  mode: `${PREFIX}mode`,
};

// Se o formato do estado mudar no futuro, aumente este número:
// jogos salvos no formato antigo serão descartados em vez de quebrar o jogo.
const SAVE_VERSION = 1;

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento disponível: segue o jogo sem salvar.
  }
}

function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // idem
  }
}

/**
 * Antes dos tamanhos de grade, o jogo 4×4 era salvo em "game" e "best".
 * Move esses dados para "game-4" e "best-4", para ninguém perder o recorde.
 */
export function migrateOldSaves() {
  for (const name of ['game', 'best']) {
    const oldKey = `${PREFIX}${name}`;
    const newKey = `${PREFIX}${name}-${GRID_SIZE}`;
    const oldValue = read(oldKey);
    if (oldValue !== null && read(newKey) === null) write(newKey, oldValue);
    remove(oldKey);
  }
}

export function loadBestScore(size) {
  const value = Number(read(KEYS.best(size)));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function saveBestScore(size, score) {
  write(KEYS.best(size), String(score));
}

/** Salva a partida em andamento (chamado depois de cada mudança). */
export function saveGame(state) {
  write(KEYS.game(state.size), JSON.stringify({ version: SAVE_VERSION, state }));
}

/** Partida salva daquele tamanho, ou null se não houver uma válida. */
export function loadGame(size) {
  const raw = read(KEYS.game(size));
  if (raw === null) return null;
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== SAVE_VERSION) return null;
    const { state } = saved;
    return isValidState(state) && state.size === size ? state : null;
  } catch {
    return null; // texto que não é JSON válido
  }
}

/** Estatísticas daquele tamanho (ficha vazia se não houver ou estiver estragada). */
export function loadStats(size) {
  try {
    const stats = JSON.parse(read(KEYS.stats(size)));
    return isValidStats(stats) ? stats : createEmptyStats();
  } catch {
    return createEmptyStats();
  }
}

export function saveStats(size, stats) {
  write(KEYS.stats(size), JSON.stringify(stats));
}

/** Último tamanho de grade escolhido (4 se nunca escolheu). */
export function loadGridSize() {
  const size = Number(read(KEYS.size));
  return SUPPORTED_SIZES.includes(size) ? size : GRID_SIZE;
}

export function saveGridSize(size) {
  write(KEYS.size, String(size));
}

export function loadTheme() {
  return read(KEYS.theme);
}

export function saveTheme(themeId) {
  write(KEYS.theme, themeId);
}

/** 'auto', 'light' ou 'dark' (ou null se nunca foi escolhido). */
export function loadModePreference() {
  return read(KEYS.mode);
}

export function saveModePreference(preference) {
  write(KEYS.mode, preference);
}
