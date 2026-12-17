import { describe, expect, test } from 'vitest';
import {
  addDays,
  bestStreak,
  completedCount,
  currentStreak,
  isValidHistory,
  maxTileForSize,
  monthGrid,
  targetForDate,
} from '../src/logic/daily.js';
import { applyMove, newGame, targetOf } from '../src/logic/game.js';
import { createRng } from '../src/logic/random.js';
import { isValidState } from '../src/logic/validate.js';
import { stateFrom } from './helpers.js';

/** Histórico com dias seguidos a partir de 2026-01-01; true = completou. */
function historyOf(results, start = '2026-01-01') {
  const history = {};
  results.forEach((completed, i) => {
    history[addDays(start, i)] = { target: 256, score: 100, completed };
  });
  return history;
}

describe('meta do desafio diário', () => {
  test('maior peça possível por grade', () => {
    expect(maxTileForSize(3)).toBe(1024);
    expect(maxTileForSize(4)).toBe(131072);
  });

  test('começa em 256', () => {
    expect(targetForDate({}, '2026-01-01', 4)).toBe(256);
  });

  test('dobra a cada 3 desafios completados', () => {
    expect(targetForDate(historyOf([true, true]), '2026-01-03', 4)).toBe(256);
    expect(targetForDate(historyOf([true, true, true]), '2026-01-04', 4)).toBe(512);
    expect(targetForDate(historyOf(Array(6).fill(true)), '2026-01-07', 4)).toBe(1024);
    expect(targetForDate(historyOf(Array(12).fill(true)), '2026-01-13', 4)).toBe(4096);
  });

  test('completados não precisam ser seguidos para subir', () => {
    expect(targetForDate(historyOf([true, false, true, false, true]), '2026-01-06', 4)).toBe(512);
  });

  test('3 falhas seguidas descem um degrau', () => {
    const history = historyOf([true, true, true, false, false, false]);
    expect(targetForDate(history, '2026-01-07', 4)).toBe(256);
  });

  test('nunca desce abaixo de 256', () => {
    expect(targetForDate(historyOf(Array(9).fill(false)), '2026-01-10', 4)).toBe(256);
  });

  test('para no teto da grade (no 3×3, 1024)', () => {
    expect(targetForDate(historyOf(Array(30).fill(true)), '2026-02-01', 3)).toBe(1024);
  });

  test('só conta dias ANTERIORES (o dia de hoje não muda a própria meta)', () => {
    const history = historyOf([true, true, true]);
    expect(targetForDate(history, '2026-01-03', 4)).toBe(256);
  });

  test('a partida vence ao formar a meta, e não 2048', () => {
    const state = { ...stateFrom([[128, 128, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), target: 256 };
    expect(targetOf(state)).toBe(256);
    expect(applyMove(state, 'left', () => 0).state.won).toBe(true);
  });

  test('meta acima de 2048 também vale', () => {
    const state = { ...stateFrom([[2048, 2048, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), target: 8192 };
    expect(applyMove(state, 'left', () => 0).state.won).toBe(false);
  });

  test('newGame guarda a meta, que é um estado válido', () => {
    const { state } = newGame(createRng(1), 4, { target: 512 });
    expect(state.target).toBe(512);
    expect(isValidState(state)).toBe(true);
    expect(isValidState({ ...state, target: 300 })).toBe(false);
  });

  test('com meta, as peças são as mesmas que sem meta (mesma seed)', () => {
    const a = newGame(createRng(5), 4).state;
    const b = newGame(createRng(5), 4, { target: 1024 }).state;
    expect(b.grid).toEqual(a.grid);
  });
});

describe('sequência de dias', () => {
  test('addDays atravessa mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('sequência atual conta até hoje', () => {
    const history = historyOf([true, true, true]); // 01, 02, 03
    expect(currentStreak(history, '2026-01-03')).toBe(3);
  });

  test('hoje ainda não completado: vale a sequência até ontem', () => {
    const history = historyOf([true, true]);
    expect(currentStreak(history, '2026-01-03')).toBe(2);
  });

  test('um dia sem completar zera a sequência atual', () => {
    expect(currentStreak(historyOf([true, true]), '2026-01-04')).toBe(0);
    expect(currentStreak(historyOf([true, false, true]), '2026-01-03')).toBe(1);
  });

  test('melhor sequência', () => {
    const history = historyOf([true, true, true, false, true, true]);
    expect(bestStreak(history)).toBe(3);
    expect(completedCount(history)).toBe(5);
    expect(bestStreak({})).toBe(0);
  });

  test('dias pulados quebram a sequência', () => {
    const history = { '2026-01-01': { target: 256, score: 1, completed: true }, '2026-01-03': { target: 256, score: 1, completed: true } };
    expect(bestStreak(history)).toBe(1);
  });
});

describe('calendário', () => {
  test('dezembro de 2026 começa numa terça', () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(weeks.at(-1)).toEqual([27, 28, 29, 30, 31, null, null]);
  });

  test('fevereiro de 2026 (28 dias, começa no domingo) cabe em 4 semanas', () => {
    const weeks = monthGrid(2026, 1);
    expect(weeks).toHaveLength(4);
    expect(weeks[0][0]).toBe(1);
  });
});

describe('validação do histórico', () => {
  test('aceita o formato certo e recusa lixo', () => {
    expect(isValidHistory(historyOf([true, false]))).toBe(true);
    expect(isValidHistory({ ontem: { target: 256, score: 1, completed: true } })).toBe(false);
    expect(isValidHistory({ '2026-01-01': { target: 256, score: -1, completed: true } })).toBe(false);
    expect(isValidHistory([])).toBe(false);
  });
});
