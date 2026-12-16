// Tudo que fica salvo no navegador (localStorage).
//
// O localStorage pode falhar (modo anônimo de alguns navegadores, armazenamento
// cheio, bloqueio por configuração). Nesses casos o jogo continua funcionando,
// só não salva — por isso todo acesso passa por read/write com try/catch.

import { isValidState } from '../logic/validate.js';

const PREFIX = '2048-quadrado:';

const KEYS = {
  best: `${PREFIX}best`,
  theme: `${PREFIX}theme`,
  mode: `${PREFIX}mode`,
  game: `${PREFIX}game`,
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

export function loadBestScore() {
  const value = Number(read(KEYS.best));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function saveBestScore(score) {
  write(KEYS.best, String(score));
}

/** Salva a partida em andamento (chamado depois de cada mudança). */
export function saveGame(state) {
  write(KEYS.game, JSON.stringify({ version: SAVE_VERSION, state }));
}

/** Partida salva, ou null se não houver uma válida. */
export function loadGame() {
  const raw = read(KEYS.game);
  if (raw === null) return null;
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== SAVE_VERSION) return null;
    return isValidState(saved.state) ? saved.state : null;
  } catch {
    return null; // texto que não é JSON válido
  }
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
