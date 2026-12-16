// Funções básicas sobre a grade.
//
// A grade é uma matriz de números: grid[linha][coluna].
// O valor 0 representa uma célula vazia.
// Nenhuma função daqui modifica a grade recebida: quando algo muda,
// uma grade nova é devolvida. Isso evita bugs difíceis de achar e
// facilita o "desfazer" (basta guardar a grade antiga).

export const EMPTY = 0;

/** Cria uma grade size×size toda vazia. */
export function createEmptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(EMPTY));
}

/** Cópia independente da grade (mudar a cópia não afeta a original). */
export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

/** Lista as posições vazias, na ordem de leitura (linha por linha). */
export function getEmptyCells(grid) {
  const cells = [];
  grid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value === EMPTY) cells.push({ row: rowIndex, col: colIndex });
    });
  });
  return cells;
}

/** true se as duas grades têm exatamente os mesmos valores. */
export function gridsEqual(a, b) {
  if (a.length !== b.length) return false;
  return a.every((row, r) => row.length === b[r].length && row.every((value, c) => value === b[r][c]));
}

/** true se existe alguma peça com valor maior ou igual a `value`. */
export function hasTileAtLeast(grid, value) {
  return grid.some((row) => row.some((cell) => cell >= value));
}

/**
 * true se ainda existe algum movimento válido.
 * Basta haver uma célula vazia ou duas peças iguais vizinhas.
 * Olhamos só para a direita e para baixo de cada célula: assim cada par
 * de vizinhos é verificado uma única vez.
 */
export function canMove(grid) {
  const size = grid.length;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const value = grid[row][col];
      if (value === EMPTY) return true;
      if (col + 1 < size && grid[row][col + 1] === value) return true;
      if (row + 1 < size && grid[row + 1][col] === value) return true;
    }
  }
  return false;
}
