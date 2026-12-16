// As regras precisam valer igual em qualquer tamanho de grade.
import { describe, expect, test } from 'vitest';
import { canMove } from '../src/logic/grid.js';
import { move } from '../src/logic/move.js';
import { createRng } from '../src/logic/random.js';
import { SUPPORTED_SIZES, applyMove, newGame } from '../src/logic/game.js';
import { countTiles, sequenceRng, stateFrom } from './helpers.js';

describe.each(SUPPORTED_SIZES)('grade %i×%i', (size) => {
  test('jogo novo tem o tamanho certo e 2 peças', () => {
    const { state } = newGame(createRng(size), size);
    expect(state.size).toBe(size);
    expect(state.grid).toHaveLength(size);
    state.grid.forEach((row) => expect(row).toHaveLength(size));
    expect(countTiles(state.grid)).toBe(2);
  });

  test('uma partida aleatória longa nunca quebra as regras', () => {
    const rng = createRng(1000 + size);
    let { state } = newGame(rng, size);
    const directions = ['up', 'left', 'down', 'right'];
    for (let i = 0; i < 400 && !state.over; i++) {
      const before = countTiles(state.grid);
      const result = applyMove(state, directions[Math.floor(rng() * 4)], rng);
      if (result.changed) {
        // Peças: as de antes, menos uma por fusão, mais a que nasceu.
        expect(countTiles(result.state.grid)).toBe(before - result.merges.length + 1);
        expect(result.state.score).toBe(state.score + result.points);
      }
      state = result.state;
    }
  });
});

describe('5×5 e 3×3 — casos conferidos à mão', () => {
  test('5×5: linha [2,2,4,4,8] para a esquerda vira [4,8,8,0,0]', () => {
    const grid = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
    grid[0] = [2, 2, 4, 4, 8];
    const result = move(grid, 'left');
    expect(result.grid[0]).toEqual([4, 8, 8, 0, 0]);
    expect(result.points).toBe(12);
  });

  test('6×6: coluna sobe com prioridade para a peça mais de cima', () => {
    const grid = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0, 0]);
    [2, 2, 2, 0, 0, 2].forEach((value, row) => {
      grid[row][0] = value;
    });
    const column = move(grid, 'up').grid.map((row) => row[0]);
    expect(column).toEqual([4, 4, 0, 0, 0, 0]);
  });

  test('3×3 cheia e sem pares: fim de jogo', () => {
    expect(
      canMove([
        [2, 4, 2],
        [4, 2, 4],
        [2, 4, 2],
      ]),
    ).toBe(false);
  });

  test('3×3: jogada que enche a grade sem pares termina o jogo', () => {
    const state = stateFrom([
      [2, 4, 2],
      [4, 2, 4],
      [8, 8, 4],
    ]);
    // Esquerda: última linha vira [16,4,0]; nasce um 2 na única vaga → [16,4,2]
    const result = applyMove(state, 'left', sequenceRng([0, 0.5]));
    expect(result.state.grid[2]).toEqual([16, 4, 2]);
    expect(result.state.over).toBe(true);
  });
});
