import { describe, expect, test } from 'vitest';
import { RANKING_SIZE, formatDuration, insertRanked, isValidRankings } from '../src/logic/rankings.js';

const entry = (id, value) => ({ id, value, date: '2026-12-16' });

describe('rankings', () => {
  test('pontos: maior primeiro', () => {
    let list = [];
    list = insertRanked(list, entry('a', 100), 'desc');
    list = insertRanked(list, entry('b', 300), 'desc');
    list = insertRanked(list, entry('c', 200), 'desc');
    expect(list.map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  test('tempos: menor primeiro', () => {
    let list = [];
    list = insertRanked(list, entry('a', 90000), 'asc');
    list = insertRanked(list, entry('b', 60000), 'asc');
    expect(list.map((e) => e.id)).toEqual(['b', 'a']);
  });

  test('guarda só os 10 melhores', () => {
    let list = [];
    for (let i = 1; i <= 15; i++) list = insertRanked(list, entry(`g${i}`, i * 10), 'desc');
    expect(list).toHaveLength(RANKING_SIZE);
    expect(list[0].value).toBe(150);
    expect(list.at(-1).value).toBe(60);
  });

  test('a mesma partida é trocada, não duplicada', () => {
    let list = insertRanked([], entry('a', 100), 'desc');
    list = insertRanked(list, entry('a', 80), 'desc'); // desfez e terminou com menos
    expect(list).toEqual([entry('a', 80)]);
  });

  test('em empate, a marca mais antiga fica na frente', () => {
    let list = insertRanked([], entry('velha', 100), 'desc');
    list = insertRanked(list, entry('nova', 100), 'desc');
    expect(list.map((e) => e.id)).toEqual(['velha', 'nova']);
  });

  test('validação', () => {
    expect(isValidRankings({ scores: [entry('a', 1)], times: [] })).toBe(true);
    expect(isValidRankings({ scores: [{ id: 'a' }], times: [] })).toBe(false);
    // datas e metas estranhas são recusadas (a tela monta HTML com elas)
    expect(isValidRankings({ scores: [{ ...entry('a', 1), date: '<b>' }], times: [] })).toBe(false);
    expect(isValidRankings({ scores: [{ ...entry('a', 1), target: '<b>' }], times: [] })).toBe(false);
    expect(isValidRankings(null)).toBe(false);
  });

  test.each([
    [0, '0:00'],
    [42900, '0:42'],
    [725000, '12:05'],
    [3723000, '1:02:03'],
  ])('formatDuration(%i) = %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});
