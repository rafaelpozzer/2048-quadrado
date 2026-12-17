import { describe, expect, test } from 'vitest';
import { createRng } from '../src/logic/random.js';
import { applyMove, canPlay, endByTime, newGame } from '../src/logic/game.js';
import {
  dailyShareText,
  dateKey,
  formatTime,
  isValidDateKey,
  seedFromDateKey,
} from '../src/logic/modes.js';
import { isValidState } from '../src/logic/validate.js';

describe('gerador retomável (createRng com skip)', () => {
  test('conta as chamadas', () => {
    const rng = createRng(9);
    rng();
    rng();
    expect(rng.calls).toBe(2);
  });

  test('createRng(seed, n) continua de onde o original parou', () => {
    const original = createRng(77);
    for (let i = 0; i < 13; i++) original();
    const resumed = createRng(77, 13);
    expect(resumed.calls).toBe(13);
    expect(Array.from({ length: 5 }, resumed)).toEqual(Array.from({ length: 5 }, original));
  });

  test('uma partida retomada no meio segue idêntica à que não parou', () => {
    const seed = 2024;
    const moves = ['left', 'up', 'right', 'down', 'left', 'left', 'up', 'down'];

    // Partida inteira, sem parar.
    const rngA = createRng(seed);
    let a = newGame(rngA).state;
    for (const m of moves) a = applyMove(a, m, rngA).state;

    // Mesma partida, "salva" no meio e retomada com createRng(seed, calls).
    const rngB = createRng(seed);
    let b = newGame(rngB).state;
    for (const m of moves.slice(0, 4)) b = applyMove(b, m, rngB).state;
    const saved = { state: JSON.parse(JSON.stringify(b)), calls: rngB.calls };
    const rngC = createRng(seed, saved.calls);
    let c = saved.state;
    for (const m of moves.slice(4)) c = applyMove(c, m, rngC).state;

    expect(c.grid).toEqual(a.grid);
    expect(c.score).toBe(a.score);
  });
});

describe('desafio diário', () => {
  test('dateKey usa o formato AAAA-MM-DD com zeros', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(isValidDateKey('2026-01-05')).toBe(true);
    expect(isValidDateKey('5/1/2026')).toBe(false);
  });

  test('mesma data → mesma seed → mesmo tabuleiro inicial', () => {
    const a = newGame(createRng(seedFromDateKey('2026-12-16'))).state;
    const b = newGame(createRng(seedFromDateKey('2026-12-16'))).state;
    expect(a).toEqual(b);
  });

  test('datas diferentes dão seeds diferentes', () => {
    const seeds = new Set(['2026-12-15', '2026-12-16', '2026-12-17', '2027-12-16'].map(seedFromDateKey));
    expect(seeds.size).toBe(4);
  });

  test('texto para compartilhar', () => {
    const base = { date: '2026-12-16', score: 12345, bestTile: 512, target: 512 };
    expect(dailyShareText({ ...base, completed: true })).toBe(
      '2048² · Desafio de 16/12/2026\n✓ Meta 512 completada\n12.345 pontos · maior peça 512',
    );
    expect(dailyShareText({ ...base, completed: false })).toContain('✗ Meta 512 não completada');
  });
});

describe('contra o tempo', () => {
  test.each([
    [180000, '3:00'],
    [65000, '1:05'],
    [59001, '1:00'], // arredonda para cima
    [200, '0:01'],
    [0, '0:00'],
    [-50, '0:00'],
  ])('formatTime(%i) = %s', (ms, text) => {
    expect(formatTime(ms)).toBe(text);
  });

  test('endByTime encerra a partida e marca timeUp', () => {
    const { state } = newGame(createRng(1));
    const ended = endByTime(state);
    expect(ended.over).toBe(true);
    expect(ended.timeUp).toBe(true);
    expect(canPlay(ended)).toBe(false);
    expect(isValidState(ended)).toBe(true);
  });

  test('endByTime numa partida já terminada não muda nada', () => {
    const { state } = newGame(createRng(1));
    const lost = { ...state, over: true };
    expect(endByTime(lost)).toBe(lost);
  });
});
