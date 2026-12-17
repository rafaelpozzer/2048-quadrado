import { describe, expect, test } from 'vitest';
import { STEPS, prepareSteps } from '../src/logic/tutorial.js';
import { canMove, hasTileAtLeast } from '../src/logic/grid.js';

// O "Como jogar" explica as regras com jogadas de exemplo. Estes testes
// garantem que cada exemplo realmente acontece como o texto diz.
const steps = prepareSteps();

describe('roteiro do "Como jogar"', () => {
  test('o primeiro passo tem uma grade de partida', () => {
    expect(STEPS[0].grid).toBeDefined();
  });

  test.each(steps.map((step, i) => [i + 1, step]).filter(([, step]) => step.direction))(
    'passo %i: a jogada muda a grade e a peça nova nasce numa casa vazia',
    (_, step) => {
      expect(step.result.moved).toBe(true);
      expect(step.result.grid[step.spawn.row][step.spawn.col]).toBe(0);
      expect([2, 4]).toContain(step.spawn.value);
    },
  );

  test('2 + 2 = 4, e os pontos sobem 4', () => {
    const step = steps.find((s) => s.caption.includes('viram uma só'));
    expect(step.result.points).toBe(4);
    expect(step.scoreAfter - step.scoreBefore).toBe(4);
  });

  test('2 2 2 2 vira 4 4 (cada peça junta uma vez)', () => {
    const step = steps.find((s) => s.caption.includes('2 2 2 2'));
    expect(step.result.grid[0]).toEqual([4, 4, 0, 0]);
  });

  test('o passo da vitória forma 2048', () => {
    const step = steps.find((s) => s.badge === 'Você venceu!');
    expect(hasTileAtLeast(step.end, 2048)).toBe(true);
  });

  test('o passo de fim de jogo não tem nenhuma jogada possível', () => {
    const step = steps.find((s) => s.badge === 'Fim de jogo');
    expect(canMove(step.start)).toBe(false);
  });
});
