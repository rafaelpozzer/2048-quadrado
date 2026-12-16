// Validação de um estado de jogo vindo de fora (do localStorage).
//
// Por que validar? O que está salvo no navegador pode estar corrompido,
// ter sido editado à mão, ou ser de uma versão antiga do jogo. Carregar
// um estado inválido quebraria o jogo; é melhor descartá-lo e começar outro.

import { GRID_SIZE } from './game.js';

/** 0 (vazio) ou uma potência de 2 a partir de 2. */
function isValidTileValue(value) {
  return value === 0 || (Number.isInteger(value) && value >= 2 && Number.isInteger(Math.log2(value)));
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

export function isValidGrid(grid, size) {
  return (
    Array.isArray(grid) &&
    grid.length === size &&
    grid.every((row) => Array.isArray(row) && row.length === size && row.every(isValidTileValue))
  );
}

function isValidPrevious(previous, size) {
  if (previous === null) return true;
  return (
    typeof previous === 'object' &&
    isValidGrid(previous.grid, size) &&
    isNonNegativeInteger(previous.score) &&
    typeof previous.won === 'boolean' &&
    typeof previous.over === 'boolean'
  );
}

/** true se `state` tem exatamente o formato descrito em game.js. */
export function isValidState(state) {
  if (typeof state !== 'object' || state === null) return false;
  // Por enquanto só existe a grade 4×4 (outros tamanhos são um "extra").
  if (state.size !== GRID_SIZE) return false;
  return (
    isValidGrid(state.grid, state.size) &&
    isNonNegativeInteger(state.score) &&
    typeof state.won === 'boolean' &&
    typeof state.keepPlaying === 'boolean' &&
    typeof state.over === 'boolean' &&
    isValidPrevious(state.previous, state.size)
  );
}
