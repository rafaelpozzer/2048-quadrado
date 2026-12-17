// Roteiro do "Como jogar": os passos da simulação e o cálculo de cada um.
// Fica separado da tela (src/ui/howTo.js) para poder ser testado: assim
// garantimos que cada jogada de exemplo faz o que o texto explica.
//
// Cada passo pode:
//   - começar de uma grade própria (grid) ou continuar de onde o anterior parou;
//   - fazer uma jogada (direction), usando a MESMA lógica do jogo (move.js);
//   - fazer nascer uma peça escolhida (spawn), para a explicação ser previsível;
//   - mostrar um selo no fim (badge), como "Você venceu!".

import { move } from './move.js';
import { cloneGrid } from './grid.js';

export const STEPS = [
  {
    caption: 'O objetivo é juntar peças iguais até formar a peça\u00a02048.',
    grid: [
      [0, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 2, 0],
    ],
  },
  {
    caption: 'Deslize o dedo (ou use as setas ou W A S D): todas as peças andam juntas até a borda.',
    direction: 'right',
    spawn: { row: 0, col: 0, value: 2 },
  },
  {
    caption: 'Quando duas peças iguais se encontram, viram uma só: 2\u00a0+\u00a02\u00a0=\u00a04. O valor da peça nova vai para os pontos.',
    direction: 'down',
    spawn: { row: 0, col: 2, value: 2 },
  },
  {
    caption: 'Depois de cada jogada nasce uma peça nova, 2 ou (às vezes) 4, num lugar vazio.',
    direction: 'left',
    spawn: { row: 1, col: 3, value: 4 },
  },
  {
    caption: 'Cada peça junta só uma vez por jogada: 2 2 2 2 vira 4 4, e não 8.',
    grid: [
      [2, 2, 2, 2],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    direction: 'left',
    spawn: { row: 3, col: 3, value: 2 },
  },
  {
    caption: 'Siga juntando: 4 → 8 → 16 → … Ao formar 2048, você vence! Depois, dá para continuar.',
    grid: [
      [1024, 1024, 0, 0],
      [8, 4, 0, 0],
      [2, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    direction: 'left',
    spawn: { row: 3, col: 2, value: 2 },
    badge: 'Você venceu!',
  },
  {
    caption: 'Se a grade encher e nenhuma jogada juntar peças, a partida acaba. Dica: guarde a maior peça num canto.',
    grid: [
      [2, 4, 8, 16],
      [16, 8, 4, 2],
      [2, 4, 8, 16],
      [16, 8, 4, 2],
    ],
    badge: 'Fim de jogo',
  },
];

/**
 * Calcula de antemão o começo e o fim de cada passo (e os pontos), para dar
 * para pular direto para qualquer passo.
 */
export function prepareSteps() {
  let grid = null;
  let score = 0;
  return STEPS.map((step) => {
    if (step.grid) {
      grid = step.grid;
      score = 0;
    }
    const start = grid;
    const scoreBefore = score;
    let result = null;
    if (step.direction) {
      result = move(start, step.direction);
      const end = cloneGrid(result.grid);
      end[step.spawn.row][step.spawn.col] = step.spawn.value;
      grid = end;
      score += result.points;
    }
    return { ...step, start, end: grid, result, scoreBefore, scoreAfter: score };
  });
}
