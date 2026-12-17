// "Como jogar": um tabuleiro de verdade que se joga sozinho, passo a passo,
// com um texto explicando cada regra.
// O roteiro (os passos) fica em src/logic/tutorial.js.

import { prepareSteps } from '../logic/tutorial.js';
import { createBoard } from './board.js';

const ARROWS = { left: '←', right: '→', up: '↑', down: '↓' };

// Tempos de cada passo (ms): mostra a grade, a seta, e então a jogada.
const ARROW_AT = 700;
const MOVE_AT = 1300;
const STEP_DURATION = 5200; // tempo para ler antes de ir ao próximo

/**
 * @param elements { board, cells, tiles, arrow, badge, caption, score, dots, prev, next, play }
 */
export function createHowTo(elements) {
  const steps = prepareSteps();
  const board = createBoard({ board: elements.board, cells: elements.cells, tiles: elements.tiles }, 4);
  let index = 0;
  let autoplay = true;
  let timers = [];

  // Bolinhas que mostram em qual passo está (e levam direto a ele).
  const dots = steps.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'howto-dot';
    dot.setAttribute('aria-label', `Passo ${i + 1} de ${steps.length}`);
    dot.addEventListener('click', () => manual(() => show(i)));
    return dot;
  });
  elements.dots.replaceChildren(...dots);

  function later(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function show(i) {
    clearTimers();
    index = (i + steps.length) % steps.length;
    const step = steps[index];

    board.render(step.start);
    elements.caption.textContent = step.caption;
    elements.score.textContent = step.scoreBefore;
    elements.arrow.hidden = true;
    elements.badge.hidden = true;
    dots.forEach((dot, n) => dot.setAttribute('aria-current', String(n === index)));

    if (step.direction) {
      later(ARROW_AT, () => {
        elements.arrow.textContent = ARROWS[step.direction];
        elements.arrow.dataset.direction = step.direction;
        elements.arrow.hidden = false;
      });
      later(MOVE_AT, () => {
        elements.arrow.hidden = true;
        board.animateMove({ ...step.result, spawned: step.spawn }, step.end);
        elements.score.textContent = step.scoreAfter;
      });
    }
    if (step.badge) {
      later(step.direction ? MOVE_AT + 400 : ARROW_AT, () => {
        elements.badge.textContent = step.badge;
        elements.badge.hidden = false;
      });
    }
    if (autoplay) later(STEP_DURATION, () => show(index + 1));
  }

  /** O jogador mexeu nos controles: para a reprodução automática. */
  function manual(action) {
    setAutoplay(false);
    action();
  }

  function setAutoplay(on) {
    autoplay = on;
    elements.play.textContent = on ? '❚❚ Pausar' : '▶ Reproduzir';
    // Durante a reprodução automática o texto não é lido sozinho a cada passo
    // (seria cansativo); nos passos manuais, o leitor de tela lê o texto novo.
    elements.caption.setAttribute('aria-live', on ? 'off' : 'polite');
  }

  elements.prev.addEventListener('click', () => manual(() => show(index - 1)));
  elements.next.addEventListener('click', () => manual(() => show(index + 1)));
  elements.play.addEventListener('click', () => {
    setAutoplay(!autoplay);
    show(index); // repete o passo atual (e, se ligou, segue sozinho)
  });

  return {
    /** Começa do primeiro passo, reproduzindo sozinho. */
    start() {
      setAutoplay(true);
      show(0);
    },
    /** Para tudo (o jogador saiu da tela). */
    stop: clearTimers,
  };
}
