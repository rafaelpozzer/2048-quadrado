// Modos de jogo: Clássico, Desafio diário e Contra o tempo.
// Funções puras (sem DOM e sem relógio), para poderem ser testadas.

export const GAME_MODES = [
  { id: 'classic', name: 'Clássico' },
  { id: 'daily', name: 'Diário' },
  { id: 'timed', name: '3 minutos' },
];

export const DEFAULT_GAME_MODE = 'classic';

/** Os modos competitivos usam sempre a grade 4×4, para a pontuação ser comparável. */
export const COMPETITIVE_SIZE = 4;

/** Duração de uma partida contra o tempo. */
export const TIMED_DURATION_MS = 3 * 60 * 1000;

export function isValidGameMode(id) {
  return GAME_MODES.some((mode) => mode.id === id);
}

// ------------------------------ Desafio diário ------------------------------

/**
 * Data no formato "AAAA-MM-DD", no fuso do aparelho.
 * O desafio vira à meia-noite de cada jogador.
 */
export function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Transforma a data num número (a seed do gerador). Mesma data → mesma seed
 * em qualquer aparelho → mesmas peças para todo mundo naquele dia.
 * Algoritmo: hash FNV-1a de 32 bits, simples e bem espalhado.
 */
export function seedFromDateKey(key) {
  let hash = 0x811c9dc5;
  for (const char of `2048²:${key}`) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/** Texto para compartilhar o resultado do desafio. */
export function dailyShareText({ date, score, bestTile, target, completed }) {
  const [year, month, day] = date.split('-');
  const result = completed ? `✓ Meta ${target} completada` : `✗ Meta ${target} não completada`;
  return (
    `2048² · Desafio de ${day}/${month}/${year}\n${result}\n` +
    `${score.toLocaleString('pt-BR')} pontos · maior peça ${bestTile}`
  );
}

// ------------------------------ Contra o tempo ------------------------------

/** "2:05" a partir de milissegundos (arredonda para cima: 0,2 s ainda mostra 0:01). */
export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function isValidRemainingTime(value) {
  return Number.isInteger(value) && value >= 0 && value <= TIMED_DURATION_MS;
}
