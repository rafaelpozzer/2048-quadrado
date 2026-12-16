import { describe, expect, test } from 'vitest';
import { move, slideLine } from '../src/logic/move.js';

// Casos obrigatórios da seção 4 (linha movida para a ESQUERDA, 0 = vazio).
describe('slideLine — tabela obrigatória', () => {
  test.each([
    { input: [2, 2, 2, 2], expected: [4, 4, 0, 0], points: 8 },
    { input: [2, 2, 2, 0], expected: [4, 2, 0, 0], points: 4 },
    { input: [4, 4, 8, 8], expected: [8, 16, 0, 0], points: 24 },
    { input: [2, 0, 2, 4], expected: [4, 4, 0, 0], points: 4 },
    { input: [4, 2, 2, 0], expected: [4, 4, 0, 0], points: 4 },
    { input: [2, 4, 8, 16], expected: [2, 4, 8, 16], points: 0 },
  ])('$input → $expected ($points pontos)', ({ input, expected, points }) => {
    const result = slideLine(input);
    expect(result.line).toEqual(expected);
    expect(result.points).toBe(points);
  });

  test('não modifica a linha recebida', () => {
    const input = [2, 2, 0, 0];
    slideLine(input);
    expect(input).toEqual([2, 2, 0, 0]);
  });

  test('origins indica de onde veio cada peça', () => {
    // [2,0,2,4] → [4,4,0,0]: o 1º 4 é a fusão dos índices 0 e 2; o 2º 4 veio do índice 3.
    expect(slideLine([2, 0, 2, 4]).origins).toEqual([[0, 2], [3], [], []]);
  });
});

// A grade é sempre quadrada, então testamos uma linha colocando-a
// como primeira linha de uma grade 4×4 com o resto vazio.
function gridWithFirstRow(row) {
  return [row, [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
}

describe('move — uma linha em cada sentido', () => {
  test('DIREITA: [2,2,2,0] → [0,0,2,4]', () => {
    const result = move(gridWithFirstRow([2, 2, 2, 0]), 'right');
    expect(result.grid[0]).toEqual([0, 0, 2, 4]);
    expect(result.points).toBe(4);
  });

  test('ESQUERDA: [2,4,8,16] não muda (moved = false)', () => {
    const result = move(gridWithFirstRow([2, 4, 8, 16]), 'left');
    expect(result.grid[0]).toEqual([2, 4, 8, 16]);
    expect(result.moved).toBe(false);
    expect(result.points).toBe(0);
  });
});

describe('move — grade inteira nos 4 sentidos', () => {
  const grid = [
    [2, 0, 2, 4],
    [0, 4, 4, 0],
    [8, 0, 0, 8],
    [2, 2, 4, 4],
  ];

  test('esquerda', () => {
    const result = move(grid, 'left');
    expect(result.grid).toEqual([
      [4, 4, 0, 0],
      [8, 0, 0, 0],
      [16, 0, 0, 0],
      [4, 8, 0, 0],
    ]);
    expect(result.points).toBe(40);
    expect(result.moved).toBe(true);
  });

  test('direita', () => {
    const result = move(grid, 'right');
    expect(result.grid).toEqual([
      [0, 0, 4, 4],
      [0, 0, 0, 8],
      [0, 0, 0, 16],
      [0, 0, 4, 8],
    ]);
    expect(result.points).toBe(40);
  });

  test('cima', () => {
    const result = move(grid, 'up');
    expect(result.grid).toEqual([
      [2, 4, 2, 4],
      [8, 2, 8, 8],
      [2, 0, 0, 4],
      [0, 0, 0, 0],
    ]);
    expect(result.points).toBe(8);
  });

  test('baixo', () => {
    const result = move(grid, 'down');
    expect(result.grid).toEqual([
      [0, 0, 0, 0],
      [2, 0, 0, 4],
      [8, 4, 2, 8],
      [2, 2, 8, 4],
    ]);
    expect(result.points).toBe(8);
  });

  test('não modifica a grade recebida', () => {
    const copy = grid.map((row) => [...row]);
    move(grid, 'left');
    move(grid, 'up');
    expect(grid).toEqual(copy);
  });

  test('lista as fusões com posição e valor', () => {
    const result = move(gridWithFirstRow([2, 0, 2, 4]), 'left');
    expect(result.merges).toEqual([{ row: 0, col: 0, value: 4 }]);
  });

  test('direção inválida gera erro', () => {
    expect(() => move(grid, 'diagonal')).toThrow();
  });
});
