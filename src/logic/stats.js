// Estatísticas do jogador (uma ficha por tamanho de grade).
//
// Quando uma partida conta?
//   - quando termina em derrota, ou
//   - quando o jogador começa outra depois de ter feito pontos nela.
//
// Cuidado com a contagem dupla: o jogador pode perder, desfazer, continuar
// e perder de novo. Por isso cada partida tem um id, e registrar de novo a
// MESMA partida só atualiza o resultado dela, sem contar outra partida.

/** Ficha vazia. */
export function createEmptyStats() {
  return {
    gamesPlayed: 0,
    wins: 0, // partidas em que formou 2048
    totalScore: 0, // soma das pontuações finais (para a média)
    bestTile: 0, // maior peça já formada
    lastGame: null, // { id, score, won } da última partida registrada
  };
}

/**
 * Registra o resultado de uma partida.
 * @param stats ficha atual
 * @param game { id, score, won }
 * @returns nova ficha (a recebida não é alterada)
 */
export function recordGame(stats, { id, score, won }) {
  const isSameGame = stats.lastGame !== null && stats.lastGame.id === id;

  // Se é a mesma partida, primeiro "desconta" o resultado antigo dela.
  const base = isSameGame
    ? {
        ...stats,
        gamesPlayed: stats.gamesPlayed - 1,
        wins: stats.wins - (stats.lastGame.won ? 1 : 0),
        totalScore: stats.totalScore - stats.lastGame.score,
      }
    : stats;

  return {
    ...base,
    gamesPlayed: base.gamesPlayed + 1,
    wins: base.wins + (won ? 1 : 0),
    totalScore: base.totalScore + score,
    lastGame: { id, score, won },
  };
}

/** Atualiza a maior peça, se `tile` for maior que a atual. */
export function updateBestTile(stats, tile) {
  return tile > stats.bestTile ? { ...stats, bestTile: tile } : stats;
}

/** Maior valor da grade. */
export function maxTile(grid) {
  return Math.max(...grid.flat());
}

/** Média de pontos por partida, arredondada (0 se ainda não há partidas). */
export function averageScore(stats) {
  return stats.gamesPlayed > 0 ? Math.round(stats.totalScore / stats.gamesPlayed) : 0;
}

/** true se `stats` tem o formato certo (vindo do localStorage). */
export function isValidStats(stats) {
  const count = (value) => Number.isInteger(value) && value >= 0;
  if (typeof stats !== 'object' || stats === null) return false;
  const lastGameOk =
    stats.lastGame === null ||
    (typeof stats.lastGame === 'object' &&
      typeof stats.lastGame.id === 'string' &&
      count(stats.lastGame.score) &&
      typeof stats.lastGame.won === 'boolean');
  return (
    count(stats.gamesPlayed) &&
    count(stats.wins) &&
    count(stats.totalScore) &&
    count(stats.bestTile) &&
    lastGameOk
  );
}
