// Utilidades compartilhadas pelos testes.

/**
 * "Gerador" que devolve os números da lista, em ordem, e depois recomeça.
 * Útil quando o teste precisa controlar exatamente onde e qual peça nasce.
 * Lembrete: spawnTile chama rng() 2 vezes → [posição, valor].
 *   valor < 0.1 → nasce 4;  valor >= 0.1 → nasce 2.
 */
export function sequenceRng(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

/** Monta um estado de jogo a partir de uma grade, para testes. */
export function stateFrom(grid, extra = {}) {
  return {
    size: grid.length,
    grid,
    score: 0,
    won: false,
    keepPlaying: false,
    over: false,
    previous: null,
    ...extra,
  };
}

/** Conta quantas peças (células diferentes de 0) a grade tem. */
export function countTiles(grid) {
  return grid.flat().filter((value) => value !== 0).length;
}
