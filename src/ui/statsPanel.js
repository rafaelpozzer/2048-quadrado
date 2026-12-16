// Painel de estatísticas (um <dialog> do HTML).
//
// Usamos o <dialog> nativo com showModal(): ele já cuida do foco, fecha com
// Esc e bloqueia cliques no resto da página, sem precisar de código extra.

import { averageScore } from '../logic/stats.js';

/**
 * @param elements { dialog, openButton, title }
 * @param getData  função que devolve { size, stats, bestScore } do momento
 */
export function createStatsPanel({ dialog, openButton, title }, getData) {
  const format = (value) => value.toLocaleString('pt-BR');

  function fill() {
    const { size, stats, bestScore } = getData();
    title.textContent = `Estatísticas · ${size}×${size}`;
    const values = {
      gamesPlayed: format(stats.gamesPlayed),
      wins: format(stats.wins),
      average: format(averageScore(stats)),
      bestTile: stats.bestTile > 0 ? format(stats.bestTile) : '—',
      best: format(bestScore),
    };
    for (const [name, text] of Object.entries(values)) {
      dialog.querySelector(`[data-stat="${name}"]`).textContent = text;
    }
  }

  openButton.addEventListener('click', () => {
    fill();
    dialog.showModal();
  });

  // Clicar fora do painel (no fundo escurecido) também fecha.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
