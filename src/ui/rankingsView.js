// Tela de rankings: abas Clássico · Diário · 3 minutos.
// Os dados vêm de quem chama (main.js), pela função getData.

import { SUPPORTED_SIZES } from '../logic/game.js';
import { averageScore } from '../logic/stats.js';
import { formatDuration } from '../logic/rankings.js';

const TABS = [
  { id: 'classic', name: 'Clássico' },
  { id: 'daily', name: 'Diário' },
  { id: 'timed', name: '3 minutos' },
];

const format = (n) => n.toLocaleString('pt-BR');

/** "2026-12-16" → "16/12/26" */
function shortDate(key) {
  const [year, month, day] = key.split('-');
  return `${day}/${month}/${year.slice(2)}`;
}

/**
 * Lista numerada de um ranking.
 * @param valueText função que transforma a entrada no texto principal
 * @param extraText função opcional com um detalhe (ex.: a meta do dia)
 */
function rankList(title, entries, empty, valueText, extraText = () => '') {
  const items = entries.length
    ? entries
        .map(
          (entry, i) => `<li>
            <span class="rank-pos">${i + 1}</span>
            <span class="rank-value">${valueText(entry)}</span>
            <span class="rank-extra">${extraText(entry)}</span>
            <span class="rank-date">${shortDate(entry.date)}</span>
          </li>`,
        )
        .join('')
    : `<li class="rank-empty">${empty}</li>`;
  return `<section class="rank-section"><h3 class="section-title">${title}</h3><ol class="rank-list">${items}</ol></section>`;
}

function statTiles(tiles) {
  return `<div class="stat-tiles">${tiles
    .map(([value, label]) => `<div class="stat-tile"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`)
    .join('')}</div>`;
}

function statsTiles(stats) {
  return statTiles([
    [format(stats.gamesPlayed), 'partidas'],
    [format(averageScore(stats)), 'média de pontos'],
    [stats.bestTile > 0 ? format(stats.bestTile) : '—', 'maior peça'],
  ]);
}

const points = (entry) => `${format(entry.value)} pts`;
const time = (entry) => formatDuration(entry.value);
const goal = (entry) => (entry.target ? `meta ${format(entry.target)}` : '');

/**
 * @param elements { tabs, sizes, body }
 * @param getData  (tab, size) → dados daquela aba:
 *   classic: { rankings, stats }      daily: { rankings, streak, bestStreak, completed, target }
 *   timed:   { rankings, stats }
 */
export function createRankingsView({ tabs, sizes, body }, getData) {
  let tab = 'classic';
  let size = 4;

  function buttons(container, options, selected, onPick) {
    container.innerHTML = options
      .map(
        ({ id, name }) =>
          `<button type="button" class="segment" data-id="${id}" aria-pressed="${String(id) === String(selected)}">${name}</button>`,
      )
      .join('');
    container.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => onPick(button.dataset.id));
    });
  }

  function draw() {
    buttons(tabs, TABS, tab, (id) => {
      tab = id;
      draw();
    });
    sizes.hidden = tab !== 'classic';
    buttons(sizes, SUPPORTED_SIZES.map((n) => ({ id: n, name: `${n}×${n}` })), size, (id) => {
      size = Number(id);
      draw();
    });

    const data = getData(tab, size);
    if (tab === 'classic') {
      body.innerHTML =
        statsTiles(data.stats) +
        rankList('Melhores pontuações', data.rankings.scores, 'Termine uma partida para entrar aqui.', points) +
        rankList('Mais rápido até 2048', data.rankings.times, 'Ninguém chegou a 2048 nesta grade ainda.', time);
    } else if (tab === 'daily') {
      body.innerHTML =
        statTiles([
          [format(data.streak), 'dias seguidos'],
          [format(data.bestStreak), 'melhor sequência'],
          [format(data.completed), 'completados'],
        ]) +
        `<p class="section-note">Meta atual: <strong>${format(data.target)}</strong></p>` +
        rankList('Melhores pontuações', data.rankings.scores, 'Jogue o desafio de hoje para entrar aqui.', points, goal) +
        rankList('Mais rápido até a meta', data.rankings.times, 'Complete um desafio para entrar aqui.', time, goal);
    } else {
      body.innerHTML =
        statsTiles(data.stats) +
        rankList('Melhores pontuações', data.rankings.scores, 'Termine uma partida de 3 minutos para entrar aqui.', points);
    }
  }

  return {
    /** Desenha de novo (chamado sempre que a tela aparece). */
    render(initialSize) {
      if (initialSize) size = initialSize;
      draw();
    },
  };
}
