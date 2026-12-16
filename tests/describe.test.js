import { expect, test } from 'vitest';
import { describeGrid } from '../src/ui/describe.js';

test('describeGrid lê a grade linha por linha, com "vazio" no lugar de 0', () => {
  const grid = [
    [2, 0, 0, 4],
    [0, 0, 0, 0],
    [0, 8, 0, 0],
    [0, 0, 0, 2048],
  ];
  expect(describeGrid(grid)).toBe(
    'Linha 1: 2, vazio, vazio, 4. ' +
      'Linha 2: vazio, vazio, vazio, vazio. ' +
      'Linha 3: vazio, 8, vazio, vazio. ' +
      'Linha 4: vazio, vazio, vazio, 2048.',
  );
});
