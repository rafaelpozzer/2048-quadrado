// Tudo que fica salvo no navegador (localStorage).
//
// O localStorage pode falhar (modo anônimo de alguns navegadores, armazenamento
// cheio, bloqueio por configuração). Nesses casos o jogo continua funcionando,
// só não salva — por isso todo acesso passa por read/write com try/catch.
//
// Cada "vaga" (slot) tem seu próprio jogo salvo, recorde e estatísticas.
// As vagas são: o tamanho da grade no modo clássico ("3", "4", "5", "6"),
// "daily" (desafio diário) e "timed" (contra o tempo). Exemplos de chaves:
//   2048-quadrado:game-4, 2048-quadrado:best-daily, 2048-quadrado:stats-timed

import { GRID_SIZE, SUPPORTED_SIZES } from '../logic/game.js';
import { isValidState } from '../logic/validate.js';
import { createEmptyStats, isValidStats } from '../logic/stats.js';
import { DEFAULT_GAME_MODE, isValidGameMode } from '../logic/modes.js';
import { createEmptyRankings, isValidRankings } from '../logic/rankings.js';
import { isValidHistory } from '../logic/daily.js';

const PREFIX = '2048-quadrado:';

const KEYS = {
  best: (slot) => `${PREFIX}best-${slot}`,
  game: (slot) => `${PREFIX}game-${slot}`,
  stats: (slot) => `${PREFIX}stats-${slot}`,
  rankings: (slot) => `${PREFIX}rankings-${slot}`,
  dailyHistory: `${PREFIX}daily-history`,
  size: `${PREFIX}size`,
  gameMode: `${PREFIX}game-mode`,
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

export function loadBestScore(slot) {
  const value = Number(read(KEYS.best(slot)));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function saveBestScore(slot, score) {
  write(KEYS.best(slot), String(score));
}

/**
 * Salva a partida em andamento (chamado depois de cada mudança).
 * @param extra dados a mais do modo, ex.: { date, rngCalls } no diário,
 *              { remainingMs } no contra o tempo
 */
export function saveGame(slot, state, extra = {}) {
  write(KEYS.game(slot), JSON.stringify({ version: SAVE_VERSION, ...extra, state }));
}

/**
 * Partida salva daquela vaga, ou null se não houver uma válida.
 * Devolve { state, ...extra }: os dados a mais são conferidos por quem usa.
 * @param size tamanho de grade que a partida precisa ter
 */
export function loadGame(slot, size) {
  const raw = read(KEYS.game(slot));
  if (raw === null) return null;
  try {
    const { version, ...saved } = JSON.parse(raw);
    if (version !== SAVE_VERSION) return null;
    return isValidState(saved.state) && saved.state.size === size ? saved : null;
  } catch {
    return null; // texto que não é JSON válido
  }
}

/** Estatísticas daquela vaga (ficha vazia se não houver ou estiver estragada). */
export function loadStats(slot) {
  try {
    const stats = JSON.parse(read(KEYS.stats(slot)));
    return isValidStats(stats) ? stats : createEmptyStats();
  } catch {
    return createEmptyStats();
  }
}

export function saveStats(slot, stats) {
  write(KEYS.stats(slot), JSON.stringify(stats));
}

/** Rankings (10 melhores pontos e tempos) daquela vaga. */
export function loadRankings(slot) {
  try {
    const rankings = JSON.parse(read(KEYS.rankings(slot)));
    return isValidRankings(rankings) ? rankings : createEmptyRankings();
  } catch {
    return createEmptyRankings();
  }
}

export function saveRankings(slot, rankings) {
  write(KEYS.rankings(slot), JSON.stringify(rankings));
}

/** Histórico do desafio diário (ver src/logic/daily.js). */
export function loadDailyHistory() {
  try {
    const history = JSON.parse(read(KEYS.dailyHistory));
    return isValidHistory(history) ? history : {};
  } catch {
    return {};
  }
}

export function saveDailyHistory(history) {
  write(KEYS.dailyHistory, JSON.stringify(history));
}

/** Último modo de jogo escolhido ('classic' se nunca escolheu). */
export function loadGameMode() {
  const mode = read(KEYS.gameMode);
  return isValidGameMode(mode) ? mode : DEFAULT_GAME_MODE;
}

export function saveGameMode(mode) {
  write(KEYS.gameMode, mode);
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
