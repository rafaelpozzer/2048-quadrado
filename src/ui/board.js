// Desenho do tabuleiro: as células de fundo e as peças.
//
// Nesta fase o desenho é simples: a cada jogada, todas as peças são
// recriadas a partir da grade. Na Fase 3 isso vai ganhar animações.

import { WIN_VALUE } from '../logic/game.js';

/**
 * Prepara o tabuleiro para uma grade size×size.
 * @param {{ board: HTMLElement, cells: HTMLElement, tiles: HTMLElement }} elements
 */
export function createBoard({ board, cells, tiles }, size) {
  board.style.setProperty('--grid-size', size);
  cells.replaceChildren(...Array.from({ length: size * size }, createCellElement));

  return {
    /** Redesenha todas as peças da grade. */
    render(grid) {
      const tileElements = [];
      grid.forEach((row, rowIndex) => {
        row.forEach((value, colIndex) => {
          if (value !== 0) tileElements.push(createTileElement(value, rowIndex, colIndex));
        });
      });
      tiles.replaceChildren(...tileElements);
    },
  };
}

function createCellElement() {
  const cell = document.createElement('div');
  cell.className = 'cell';
  return cell;
}

/**
 * Cria o elemento de uma peça.
 * Estrutura: .tile (posição) > .tile-inner (cor e formato) > .tile-number
 */
export function createTileElement(value, row, col) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.style.setProperty('--row', row);
  tile.style.setProperty('--col', col);

  const inner = document.createElement('div');
  inner.className = 'tile-inner';
  // Acima de 2048 todas as peças usam o mesmo estilo "super".
  inner.dataset.value = value <= WIN_VALUE ? String(value) : 'super';
  inner.dataset.digits = String(String(value).length);

  const number = document.createElement('span');
  number.className = 'tile-number';
  number.textContent = value;

  inner.append(number);
  tile.append(inner);
  return tile;
}
