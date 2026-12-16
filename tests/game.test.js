import { describe, expect, test } from 'vitest';
import { canMove } from '../src/logic/grid.js';
import { spawnTile } from '../src/logic/spawn.js';
import { createRng } from '../src/logic/random.js';
import {
  applyMove,
  canPlay,
  canUndo,
  continuePlaying,
  isWinScreen,
  newGame,
  undo,
} from '../src/logic/game.js';
import { countTiles, sequenceRng, stateFrom } from './helpers.js';

describe('spawnTile', () => {
  const grid = [
    [2, 0],
    [0, 4],
  ];

  test('nasce 2 quando o sorteio de valor é >= 0.1', () => {
    const { tile } = spawnTile(grid, sequenceRng([0, 0.5]));
    expect(tile).toEqual({ row: 0, col: 1, value: 2 });
  });

  test('nasce 4 quando o sorteio de valor é < 0.1', () => {
    const { tile } = spawnTile(grid, sequenceRng([0.99, 0.05]));
    expect(tile).toEqual({ row: 1, col: 0, value: 4 });
  });

  test('nasce só em célula vazia e não modifica a grade original', () => {
    const result = spawnTile(grid, sequenceRng([0, 0.5]));
    expect(result.grid).toEqual([
      [2, 2],
      [0, 4],
    ]);
    expect(grid).toEqual([
      [2, 0],
      [0, 4],
    ]);
  });

  test('grade cheia: não nasce nada', () => {
    const full = [
      [2, 4],
      [4, 2],
    ];
    expect(spawnTile(full, sequenceRng([0])).tile).toBeNull();
  });

  test('proporção de 4 fica perto de 10% em muitos sorteios', () => {
    const rng = createRng(7);
    const empty = [[0]];
    let fours = 0;
    const total = 10000;
    for (let i = 0; i < total; i++) {
      if (spawnTile(empty, rng).tile.value === 4) fours++;
    }
    expect(fours / total).toBeGreaterThan(0.08);
    expect(fours / total).toBeLessThan(0.12);
  });
});

describe('newGame', () => {
  test('começa com 2 peças e pontuação 0', () => {
    const { state, spawned } = newGame(createRng(1));
    expect(countTiles(state.grid)).toBe(2);
    expect(spawned).toHaveLength(2);
    expect(state.score).toBe(0);
    expect(state.size).toBe(4);
    expect(state.previous).toBeNull();
  });

  test('cada partida ganha um id; desfazer mantém o mesmo id', () => {
    const rng = createRng(3);
    const a = newGame(rng).state;
    const b = newGame(rng).state;
    expect(a.id).toBeTypeOf('string');
    expect(a.id).not.toBe(b.id);
    const moved = ['left', 'right', 'up', 'down'].map((d) => applyMove(a, d, rng)).find((r) => r.changed).state;
    expect(moved.id).toBe(a.id);
    expect(undo(moved).id).toBe(a.id);
  });

  test('mesma seed gera o mesmo início (determinístico)', () => {
    expect(newGame(createRng(99)).state).toEqual(newGame(createRng(99)).state);
  });
});

describe('applyMove', () => {
  test('movimento válido: soma pontos e nasce exatamente 1 peça nova', () => {
    const state = stateFrom([
      [2, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    const result = applyMove(state, 'left', sequenceRng([0, 0.5]));
    expect(result.changed).toBe(true);
    expect(result.points).toBe(4);
    expect(result.state.score).toBe(4);
    // 1 peça da fusão + 1 que nasceu
    expect(countTiles(result.state.grid)).toBe(2);
    expect(result.spawned).not.toBeNull();
  });

  test('movimento inválido: nada muda e NÃO nasce peça', () => {
    // Nenhuma linha consegue ir para a esquerda.
    const state = stateFrom([
      [2, 4, 8, 16],
      [4, 8, 16, 32],
      [2, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    const result = applyMove(state, 'left', sequenceRng([0, 0.5]));
    expect(result.changed).toBe(false);
    expect(result.spawned).toBeNull();
    expect(result.state).toBe(state); // literalmente o mesmo objeto
  });

  test('detecta derrota quando a grade enche sem fusões possíveis', () => {
    const state = stateFrom([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 8, 8],
    ]);
    // Esquerda: última linha vira [4,2,16,0]; nasce um 2 na única vaga (3,3).
    const result = applyMove(state, 'left', sequenceRng([0, 0.5]));
    expect(result.state.grid[3]).toEqual([4, 2, 16, 2]);
    expect(result.state.over).toBe(true);
    expect(canPlay(result.state)).toBe(false);
  });

  test('depois da derrota, nenhum movimento é aceito', () => {
    const state = stateFrom(
      [
        [2, 4],
        [4, 2],
      ],
      { over: true },
    );
    expect(applyMove(state, 'up', sequenceRng([0, 0.5])).changed).toBe(false);
  });

  test('vitória ao formar 2048; jogo pausa até escolher continuar', () => {
    const state = stateFrom([
      [1024, 1024, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    const rng = sequenceRng([0, 0.5]);
    const won = applyMove(state, 'left', rng).state;
    expect(won.won).toBe(true);
    expect(isWinScreen(won)).toBe(true);
    expect(applyMove(won, 'down', rng).changed).toBe(false);

    const continuing = continuePlaying(won);
    expect(isWinScreen(continuing)).toBe(false);
    expect(applyMove(continuing, 'down', rng).changed).toBe(true);
  });
});

describe('canMove (fim de jogo)', () => {
  test('grade cheia sem pares iguais → sem movimentos', () => {
    expect(
      canMove([
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ]),
    ).toBe(false);
  });

  test('grade cheia com um par vertical → ainda dá para mover', () => {
    expect(
      canMove([
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 8],
        [4, 2, 4, 8],
      ]),
    ).toBe(true);
  });

  test('grade cheia com um par horizontal → ainda dá para mover', () => {
    expect(
      canMove([
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 8, 8],
      ]),
    ).toBe(true);
  });

  test('qualquer célula vazia → dá para mover', () => {
    expect(
      canMove([
        [2, 4, 2, 4],
        [4, 2, 0, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ]),
    ).toBe(true);
  });
});

describe('undo', () => {
  const start = stateFrom([
    [2, 2, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ]);

  test('restaura grade e pontuação da jogada anterior', () => {
    const after = applyMove(start, 'left', sequenceRng([0, 0.5])).state;
    expect(canUndo(after)).toBe(true);
    const back = undo(after);
    expect(back.grid).toEqual(start.grid);
    expect(back.score).toBe(0);
  });

  test('só 1 nível: depois de desfazer, não dá para desfazer de novo', () => {
    const after = applyMove(start, 'left', sequenceRng([0, 0.5])).state;
    const back = undo(after);
    expect(canUndo(back)).toBe(false);
    expect(undo(back)).toBe(back);
  });

  test('movimento inválido não apaga o desfazer disponível', () => {
    const after = applyMove(start, 'left', sequenceRng([0, 0.5])).state;
    // Grade agora: [4,0,0,0] + peça nova em (0,1) → [4,2,0,0]; esquerda é inválido.
    const invalid = applyMove(after, 'left', sequenceRng([0, 0.5]));
    expect(invalid.changed).toBe(false);
    expect(undo(invalid.state).grid).toEqual(start.grid);
  });

  test('funciona depois da derrota e tira o estado de derrota', () => {
    const almost = stateFrom([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 8, 8],
    ]);
    const lost = applyMove(almost, 'left', sequenceRng([0, 0.5])).state;
    expect(lost.over).toBe(true);
    const back = undo(lost);
    expect(back.over).toBe(false);
    expect(back.grid).toEqual(almost.grid);
  });
});
