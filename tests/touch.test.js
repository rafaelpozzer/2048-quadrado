import { describe, expect, test } from 'vitest';
import { SWIPE_MIN_DISTANCE, directionFromDelta } from '../src/input/touch.js';

describe('directionFromDelta (swipe)', () => {
  test.each([
    [100, 0, 'right'],
    [-100, 0, 'left'],
    [0, 100, 'down'], // y cresce para baixo na tela
    [0, -100, 'up'],
    [80, 30, 'right'], // diagonal: vence o eixo maior
    [-20, -90, 'up'],
  ])('dx=%i, dy=%i → %s', (dx, dy, expected) => {
    expect(directionFromDelta(dx, dy)).toBe(expected);
  });

  test('abaixo do limiar não é swipe (é um toque)', () => {
    expect(directionFromDelta(SWIPE_MIN_DISTANCE - 1, 0)).toBeNull();
    expect(directionFromDelta(5, -8)).toBeNull();
  });

  test('exatamente no limiar já conta', () => {
    expect(directionFromDelta(0, SWIPE_MIN_DISTANCE)).toBe('down');
  });
});
