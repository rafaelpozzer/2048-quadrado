// Desafio diário: meta que se adapta ao jogador, sequência de dias e calendário.
// Funções puras: recebem o histórico e a data, sem tocar em relógio ou tela.
//
// Histórico (salvo no aparelho): um objeto com uma entrada por dia jogado.
//   { "2026-12-16": { target: 256, score: 1840, completed: true, timeMs: 95000 } }
//   target     meta daquele dia (peça a formar)
//   score      pontuação da tentativa
//   completed  formou a meta?
//   timeMs     tempo de jogo até formar a meta (só se completou)
// Um dia só entra no histórico depois da 1ª jogada.
//
// Como a meta muda:
//   - começa em 256;
//   - a cada 3 desafios completados, dobra (512, 1024, 2048, 4096, ...);
//   - 3 falhas seguidas fazem ela cair um degrau (nunca fica impossível);
//   - o teto é a maior peça que cabe na grade (no 4×4, 131.072).
// Dias sem jogar não contam nem como acerto nem como falha.

import { isValidDateKey } from './modes.js';

export const FIRST_TARGET = 256;
export const COMPLETIONS_TO_LEVEL_UP = 3;
export const FAILURES_TO_LEVEL_DOWN = 3;

/**
 * Maior peça possível numa grade size×size: com todas as casas ocupadas
 * em escada (2, 4, 8, ...) e um 4 nascendo no fim, chega-se a 2^(casas+1).
 * No 4×4: 2^17 = 131.072.
 */
export function maxTileForSize(size) {
  return 2 ** (size * size + 1);
}

/** Dias do histórico em ordem cronológica ("AAAA-MM-DD" ordena como texto). */
function sortedDays(history) {
  return Object.keys(history).sort();
}

/**
 * Meta do desafio de um dia, calculada pelos dias ANTERIORES a ele.
 * @param history histórico do jogador
 * @param key     dia do desafio ("AAAA-MM-DD")
 * @param size    tamanho da grade do desafio
 */
export function targetForDate(history, key, size) {
  const maxLevel = Math.log2(maxTileForSize(size) / FIRST_TARGET);
  let level = 0;
  let completions = 0; // desde a última mudança de nível
  let failures = 0; // seguidas

  for (const day of sortedDays(history)) {
    if (day >= key) break;
    if (history[day].completed) {
      completions++;
      failures = 0;
      if (completions === COMPLETIONS_TO_LEVEL_UP) {
        level = Math.min(level + 1, maxLevel);
        completions = 0;
      }
    } else {
      failures++;
      if (failures === FAILURES_TO_LEVEL_DOWN) {
        level = Math.max(level - 1, 0);
        failures = 0;
        completions = 0;
      }
    }
  }
  return FIRST_TARGET * 2 ** level;
}

/** Soma dias a uma data "AAAA-MM-DD" (n pode ser negativo). */
export function addDays(key, n) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day + n);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function isCompleted(history, key) {
  return history[key]?.completed === true;
}

/**
 * Dias seguidos completando o desafio, até hoje.
 * Se hoje ainda não foi completado, a sequência de ontem continua valendo
 * (o jogador ainda tem o dia todo para mantê-la).
 */
export function currentStreak(history, today) {
  let day = isCompleted(history, today) ? today : addDays(today, -1);
  let streak = 0;
  while (isCompleted(history, day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** Maior sequência de dias seguidos completando o desafio. */
export function bestStreak(history) {
  let best = 0;
  let streak = 0;
  let previous = null;
  for (const day of sortedDays(history)) {
    if (!isCompleted(history, day)) {
      streak = 0;
      previous = null;
      continue;
    }
    streak = previous !== null && addDays(previous, 1) === day ? streak + 1 : 1;
    previous = day;
    best = Math.max(best, streak);
  }
  return best;
}

export function completedCount(history) {
  return Object.values(history).filter((entry) => entry.completed).length;
}

/**
 * Semanas de um mês para o calendário, começando no domingo.
 * @param year   ex.: 2026
 * @param month  0 = janeiro ... 11 = dezembro
 * @returns arrays de 7 posições com o número do dia ou null (fora do mês)
 */
export function monthGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay(); // 0 = domingo
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function isValidEntry(entry) {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    Number.isInteger(entry.target) &&
    entry.target >= 4 &&
    Number.isInteger(entry.score) &&
    entry.score >= 0 &&
    typeof entry.completed === 'boolean' &&
    (entry.timeMs === undefined || (Number.isInteger(entry.timeMs) && entry.timeMs >= 0))
  );
}

export function isValidHistory(history) {
  return (
    typeof history === 'object' &&
    history !== null &&
    !Array.isArray(history) &&
    Object.entries(history).every(([key, entry]) => isValidDateKey(key) && isValidEntry(entry))
  );
}
