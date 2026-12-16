// Desenho do tabuleiro: as células de fundo, as peças e as animações.
//
// Como uma jogada é animada (animateMove):
//   1. Cria as peças nas posições ANTIGAS (from), com os valores antigos.
//   2. Muda --row/--col para as posições NOVAS (to): o CSS anima o deslizar.
//   3. Ao fim do deslizar, redesenha a grade final: peças fundidas fazem
//      "pop" e a peça nova "surge".
//
// Se outra jogada chegar no meio da animação, a anterior é abandonada e a
// nova começa das posições finais da anterior. O estado do jogo já foi
// atualizado antes de qualquer animação, então nunca fica inconsistente:
// a animação é só "encenação".

import { WIN_VALUE } from '../logic/game.js';
import { APPEAR_MS, POP_MS, SCORE_GAIN_MS, SLIDE_MS, prefersReducedMotion } from './motion.js';
import { describeGrid } from './describe.js';

/**
 * Prepara o tabuleiro para uma grade size×size.
 * @param {{ board: HTMLElement, cells: HTMLElement, tiles: HTMLElement }} elements
 */
export function createBoard({ board, cells, tiles }, size) {
  board.style.setProperty('--slide-duration', `${SLIDE_MS}ms`);
  board.style.setProperty('--pop-duration', `${POP_MS}ms`);
  board.style.setProperty('--appear-duration', `${APPEAR_MS}ms`);
  // O "+N" fica fora do tabuleiro, então esta vai no <html>.
  document.documentElement.style.setProperty('--score-gain-duration', `${SCORE_GAIN_MS}ms`);

  let pendingTimer = null; // fim do deslizar em andamento (se houver)

  /** Troca o tamanho da grade: refaz as células de fundo e avisa o CSS. */
  function setSize(newSize) {
    cancelPendingAnimation();
    board.style.setProperty('--grid-size', newSize);
    board.dataset.size = newSize;
    cells.replaceChildren(...Array.from({ length: newSize * newSize }, createCellElement));
    tiles.replaceChildren();
  }
  setSize(size);

  function cancelPendingAnimation() {
    if (pendingTimer !== null) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  }

  /**
   * Desenha a grade sem deslizar.
   * @param highlights { merges, spawned } — listas de células que ganham
   *                   "pop" (fusão) ou "surgir" (peça nova)
   */
  function render(grid, { merges = [], spawned = [] } = {}) {
    cancelPendingAnimation();
    const cellKey = ({ row, col }) => `${row},${col}`;
    const mergedCells = new Set(merges.map(cellKey));
    const spawnedCells = new Set(spawned.map(cellKey));

    const tileElements = [];
    grid.forEach((rowValues, row) => {
      rowValues.forEach((value, col) => {
        if (value === 0) return;
        const tile = createTileElement(value, row, col);
        const inner = tile.firstElementChild;
        if (mergedCells.has(cellKey({ row, col }))) {
          tile.classList.add('tile-on-top'); // a peça que "pula" fica por cima
          inner.classList.add('tile-merged');
        }
        if (spawnedCells.has(cellKey({ row, col }))) {
          inner.classList.add('tile-new');
        }
        tileElements.push(tile);
      });
    });
    tiles.replaceChildren(...tileElements);
    // A camada de peças tem role="img": leitores de tela leem esta descrição.
    tiles.setAttribute('aria-label', `Tabuleiro. ${describeGrid(grid)}`);
  }

  /** Anima o resultado de applyMove e termina mostrando finalGrid. */
  function animateMove({ transitions, merges, spawned }, finalGrid) {
    cancelPendingAnimation();
    if (prefersReducedMotion()) {
      render(finalGrid); // sem deslizar, sem pop, sem surgir
      return;
    }

    // 1. Peças nas posições antigas.
    const sliding = transitions.map(({ from, value }) => createTileElement(value, from.row, from.col));
    tiles.replaceChildren(...sliding);

    // Ler o tamanho de um elemento obriga o navegador a "aplicar" as posições
    // iniciais agora. Sem isso ele juntaria os passos 1 e 2 e não animaria.
    tiles.getBoundingClientRect();

    // 2. Posições novas: o CSS (classe tile-sliding) faz a transição.
    sliding.forEach((tile, index) => {
      const { to } = transitions[index];
      tile.classList.add('tile-sliding');
      tile.style.setProperty('--row', to.row);
      tile.style.setProperty('--col', to.col);
    });

    // 3. Grade final com os efeitos de fusão e peça nova.
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      render(finalGrid, { merges, spawned: spawned ? [spawned] : [] });
    }, SLIDE_MS);
  }

  return { render, animateMove, setSize };
}

function createCellElement() {
  const cell = document.createElement('div');
  cell.className = 'cell';
  return cell;
}

/**
 * Cria o elemento de uma peça.
 * Estrutura: .tile (posição) > .tile-inner (cor, formato e escala) > .tile-number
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
