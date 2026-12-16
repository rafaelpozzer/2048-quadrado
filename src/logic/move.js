// Movimentos e fusões.
//
// Ideia central: só existe UMA implementação da regra de deslizar
// (slideLine, sempre "para a esquerda"). Para as outras direções, lemos cada
// linha/coluna já na ordem certa — começando pela borda para onde as peças
// vão — e aplicamos a mesma função. Assim as regras nunca ficam diferentes
// entre uma direção e outra.

import { EMPTY, createEmptyGrid, gridsEqual } from './grid.js';

export const DIRECTIONS = ['up', 'down', 'left', 'right'];

/**
 * Desliza uma linha para a esquerda, fundindo peças iguais.
 *
 * Regras (seção 4 do projeto):
 * - cada peça só se funde uma vez por movimento;
 * - a prioridade de fusão é da peça mais próxima da borda (a da esquerda),
 *   o que acontece naturalmente porque percorremos da esquerda para a direita.
 *
 * @param {number[]} line ex.: [2, 2, 2, 0]
 * @returns {{ line: number[], points: number, origins: number[][] }}
 *   line    → linha resultante, ex.: [4, 2, 0, 0]
 *   points  → pontos ganhos (soma das peças criadas por fusão)
 *   origins → para cada célula do resultado, de quais índices da linha original
 *             vieram as peças: [] (vazia), [i] (só deslizou) ou [i, j] (fusão).
 *             A interface usa isso para saber de onde animar cada peça.
 */
export function slideLine(line) {
  const result = [];
  const origins = [];
  let points = 0;
  // A última peça colocada ainda pode receber uma fusão?
  // Fica false logo depois de uma fusão — é isso que impede [2,2,2,2] de virar [8].
  let lastCanMerge = false;

  line.forEach((value, index) => {
    if (value === EMPTY) return;

    const last = result.length - 1;
    if (lastCanMerge && result[last] === value) {
      result[last] = value * 2;
      origins[last].push(index);
      points += value * 2;
      lastCanMerge = false;
    } else {
      result.push(value);
      origins.push([index]);
      lastCanMerge = true;
    }
  });

  // Completa com vazios até o tamanho original.
  while (result.length < line.length) {
    result.push(EMPTY);
    origins.push([]);
  }

  return { line: result, points, origins };
}

/**
 * Posições de uma linha/coluna, ordenadas a partir da borda para onde as
 * peças se movem. Ex.: para 'right', a primeira posição é a coluna da direita.
 */
function linePositions(size, direction, index) {
  const positions = [];
  for (let k = 0; k < size; k++) {
    switch (direction) {
      case 'left':
        positions.push({ row: index, col: k });
        break;
      case 'right':
        positions.push({ row: index, col: size - 1 - k });
        break;
      case 'up':
        positions.push({ row: k, col: index });
        break;
      case 'down':
        positions.push({ row: size - 1 - k, col: index });
        break;
    }
  }
  return positions;
}

/**
 * Aplica um movimento à grade inteira.
 *
 * @param {number[][]} grid
 * @param {'up'|'down'|'left'|'right'} direction
 * @returns {{
 *   grid: number[][],      nova grade (a original não é alterada)
 *   points: number,        pontos ganhos neste movimento
 *   moved: boolean,        false se nada mudou (movimento inválido)
 *   transitions: Array<{ from: {row,col}, to: {row,col}, value: number }>,
 *                          para onde foi cada peça (inclusive as que não andaram)
 *   merges: Array<{ row, col, value }>  células onde houve fusão e o novo valor
 * }}
 */
export function move(grid, direction) {
  if (!DIRECTIONS.includes(direction)) {
    throw new Error(`Direção inválida: ${direction}`);
  }

  const size = grid.length;
  const newGrid = createEmptyGrid(size);
  const transitions = [];
  const merges = [];
  let points = 0;

  for (let index = 0; index < size; index++) {
    const positions = linePositions(size, direction, index);
    const values = positions.map(({ row, col }) => grid[row][col]);
    const result = slideLine(values);
    points += result.points;

    result.line.forEach((value, k) => {
      const to = positions[k];
      newGrid[to.row][to.col] = value;

      const sources = result.origins[k];
      sources.forEach((source) => {
        transitions.push({ from: positions[source], to, value: values[source] });
      });
      if (sources.length === 2) {
        merges.push({ row: to.row, col: to.col, value });
      }
    });
  }

  return {
    grid: newGrid,
    points,
    moved: !gridsEqual(grid, newGrid),
    transitions,
    merges,
  };
}
