import { describe, expect, test } from 'vitest';
import { createRng } from '../src/logic/random.js';

describe('createRng', () => {
  test('mesma seed gera a mesma sequência', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 10 }, a);
    const seqB = Array.from({ length: 10 }, b);
    expect(seqA).toEqual(seqB);
  });

  test('seeds diferentes geram sequências diferentes', () => {
    const a = Array.from({ length: 5 }, createRng(1));
    const b = Array.from({ length: 5 }, createRng(2));
    expect(a).not.toEqual(b);
  });

  test('valores ficam sempre em [0, 1)', () => {
    const rng = createRng(123);
    for (let i = 0; i < 10000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});
