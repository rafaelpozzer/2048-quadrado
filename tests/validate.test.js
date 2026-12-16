import { describe, expect, test } from 'vitest';
import { isValidState } from '../src/logic/validate.js';
import { applyMove, newGame } from '../src/logic/game.js';
import { createRng } from '../src/logic/random.js';

const rng = createRng(5);
const fresh = newGame(rng).state;
// Com 2 peças, pelo menos uma das direções sempre muda a grade.
const afterMove = ['left', 'right', 'up', 'down']
  .map((direction) => applyMove(fresh, direction, rng))
  .find((result) => result.changed).state;

describe('isValidState', () => {
  test('aceita um jogo novo', () => {
    expect(isValidState(fresh)).toBe(true);
  });

  test('aceita um jogo com jogada anterior (desfazer)', () => {
    expect(afterMove.previous).not.toBeNull();
    expect(isValidState(afterMove)).toBe(true);
  });

  test('aceita jogo salvo antes das estatísticas (sem id)', () => {
    const { id, ...withoutId } = fresh;
    expect(id).toBeTypeOf('string');
    expect(isValidState(withoutId)).toBe(true);
  });

  test.each([3, 4, 5, 6])('aceita um jogo novo %i×%i', (size) => {
    expect(isValidState(newGame(createRng(size), size).state)).toBe(true);
  });

  test('aceita o estado depois de passar por JSON (como no localStorage)', () => {
    expect(isValidState(JSON.parse(JSON.stringify(afterMove)))).toBe(true);
  });

  test.each([
    ['null', null],
    ['texto', 'oi'],
    ['sem grade', { ...fresh, grid: undefined }],
    ['grade 3×3 num estado que diz size 4', { ...fresh, grid: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }],
    ['tamanho não suportado (7)', newGame(createRng(1), 7).state],
    ['size não é número', { ...fresh, size: '4' }],
    ['id que não é texto', { ...fresh, id: 42 }],
    ['id vazio', { ...fresh, id: '' }],
    ['valor que não é potência de 2', { ...fresh, grid: [[3, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }],
    ['peça de valor 1', { ...fresh, grid: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }],
    ['pontuação negativa', { ...fresh, score: -4 }],
    ['pontuação em texto', { ...fresh, score: '10' }],
    ['won ausente', { ...fresh, won: undefined }],
    ['previous quebrado', { ...fresh, previous: { grid: [], score: 0, won: false, over: false } }],
  ])('rejeita: %s', (_, state) => {
    expect(isValidState(state)).toBe(false);
  });
});
