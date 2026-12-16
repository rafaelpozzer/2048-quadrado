// Nascimento de peças novas.

import { cloneGrid, getEmptyCells } from './grid.js';

/** Chance de a peça nova ser 4 em vez de 2 (10%). */
export const FOUR_PROBABILITY = 0.1;

/**
 * Coloca uma peça nova (2 com 90% de chance, 4 com 10%) numa célula vazia
 * escolhida ao acaso.
 *
 * O sorteio usa `rng` em duas chamadas, sempre nesta ordem:
 *   1ª → qual célula vazia;  2ª → qual valor.
 * Manter a ordem fixa é o que deixa os testes previsíveis.
 *
 * @param {number[][]} grid
 * @param {() => number} rng gerador que devolve números em [0, 1)
 * @returns {{ grid: number[][], tile: { row, col, value } | null }}
 *   tile é null se a grade estava cheia (nada nasce).
 */
export function spawnTile(grid, rng) {
  const empty = getEmptyCells(grid);
  if (empty.length === 0) return { grid, tile: null };

  const { row, col } = empty[Math.floor(rng() * empty.length)];
  const value = rng() < FOUR_PROBABILITY ? 4 : 2;

  const newGrid = cloneGrid(grid);
  newGrid[row][col] = value;
  return { grid: newGrid, tile: { row, col, value } };
}
