import { describe, expect, test } from 'vitest';
import {
  averageScore,
  createEmptyStats,
  isValidStats,
  maxTile,
  recordGame,
  updateBestTile,
} from '../src/logic/stats.js';

describe('recordGame', () => {
  test('conta partidas, vitórias e soma pontos', () => {
    let stats = createEmptyStats();
    stats = recordGame(stats, { id: 'a', score: 1000, won: false });
    stats = recordGame(stats, { id: 'b', score: 3000, won: true });
    expect(stats.gamesPlayed).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.totalScore).toBe(4000);
    expect(averageScore(stats)).toBe(2000);
  });

  test('a mesma partida registrada de novo (perdeu, desfez, perdeu) conta uma vez só', () => {
    let stats = createEmptyStats();
    stats = recordGame(stats, { id: 'a', score: 500, won: false });
    stats = recordGame(stats, { id: 'a', score: 800, won: false });
    expect(stats.gamesPlayed).toBe(1);
    expect(stats.totalScore).toBe(800);
  });

  test('atualizar a mesma partida também corrige a vitória', () => {
    let stats = createEmptyStats();
    stats = recordGame(stats, { id: 'a', score: 500, won: true });
    stats = recordGame(stats, { id: 'a', score: 900, won: true });
    expect(stats.wins).toBe(1);
  });

  test('não modifica a ficha recebida', () => {
    const stats = createEmptyStats();
    recordGame(stats, { id: 'a', score: 10, won: false });
    expect(stats).toEqual(createEmptyStats());
  });
});

describe('outras funções', () => {
  test('média é 0 sem partidas e arredonda', () => {
    expect(averageScore(createEmptyStats())).toBe(0);
    expect(averageScore({ ...createEmptyStats(), gamesPlayed: 3, totalScore: 1000 })).toBe(333);
  });

  test('updateBestTile só aumenta', () => {
    let stats = updateBestTile(createEmptyStats(), 256);
    stats = updateBestTile(stats, 64);
    expect(stats.bestTile).toBe(256);
  });

  test('maxTile acha o maior valor da grade', () => {
    expect(maxTile([[2, 0], [512, 4]])).toBe(512);
  });

  test('isValidStats aceita fichas certas e rejeita estragadas', () => {
    const good = recordGame(createEmptyStats(), { id: 'x', score: 4, won: false });
    expect(isValidStats(createEmptyStats())).toBe(true);
    expect(isValidStats(JSON.parse(JSON.stringify(good)))).toBe(true);
    expect(isValidStats(null)).toBe(false);
    expect(isValidStats({ ...good, gamesPlayed: -1 })).toBe(false);
    expect(isValidStats({ ...good, lastGame: { id: 3, score: 4, won: false } })).toBe(false);
  });
});
