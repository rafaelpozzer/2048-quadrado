// Regras de uma partida: começar, jogar, vencer, perder e desfazer.
//
// Formato do estado (um objeto simples, fácil de salvar no localStorage):
// {
//   size: 4,
//   grid: number[][],      0 = vazio
//   score: number,
//   won: boolean,          já formou 2048 nesta partida?
//   keepPlaying: boolean,  escolheu "Continuar jogando" após vencer?
//   over: boolean,         derrota: grade cheia e sem fusões possíveis
//   previous: { grid, score, won, over } | null   jogada anterior (desfazer)
//   id: string             identifica a partida (para as estatísticas não
//                          contarem a mesma partida duas vezes). Jogos salvos
//                          antes das estatísticas não têm id; o main.js cria um.
//   timeUp?: true          só no modo Contra o tempo, quando o tempo acabou
//   target?: number        peça que vence a partida; sem ele, 2048. O desafio
//                          diário usa metas diferentes (256, 512, ...).
// }
//
// Todas as funções devolvem um estado NOVO; o antigo nunca é modificado.

import { canMove, createEmptyGrid, hasTileAtLeast } from './grid.js';
import { move } from './move.js';
import { spawnTile } from './spawn.js';

export const GRID_SIZE = 4; // tamanho padrão
export const SUPPORTED_SIZES = [3, 4, 5, 6]; // tamanhos que o jogador pode escolher
export const WIN_VALUE = 2048;
export const START_TILES = 2;

/** Peça que vence esta partida (2048, ou a meta do desafio diário). */
export function targetOf(state) {
  return state.target ?? WIN_VALUE;
}

/**
 * Começa uma partida nova com 2 peças aleatórias.
 * @param options { target } meta da partida (opcional; padrão 2048)
 * @returns {{ state, spawned: Array<{row,col,value}> }}
 */
export function newGame(rng, size = GRID_SIZE, options = {}) {
  let grid = createEmptyGrid(size);
  const spawned = [];
  for (let i = 0; i < START_TILES; i++) {
    const result = spawnTile(grid, rng);
    grid = result.grid;
    spawned.push(result.tile);
  }

  const state = {
    size,
    grid,
    score: 0,
    won: false,
    keepPlaying: false,
    over: false,
    previous: null,
    // Sorteado DEPOIS das peças: assim a mesma seed continua gerando as
    // mesmas peças iniciais de antes.
    id: createGameId(rng),
  };
  if (options.target !== undefined) state.target = options.target;
  return { state, spawned };
}

/** Identificador curto e aleatório de partida, ex.: "1k3x9za". */
export function createGameId(rng) {
  return Math.floor(rng() * 4294967296).toString(36);
}

/** A tela de vitória deve aparecer? (venceu e ainda não escolheu continuar) */
export function isWinScreen(state) {
  return state.won && !state.keepPlaying;
}

/** O jogador pode fazer movimentos agora? */
export function canPlay(state) {
  return !state.over && !isWinScreen(state);
}

/**
 * Tenta fazer uma jogada.
 *
 * Se o movimento não alterar a grade (ou o jogo estiver parado), nada muda:
 * o mesmo estado é devolvido, com changed = false, e NÃO nasce peça nova.
 *
 * @returns {{
 *   state,          estado depois da jogada
 *   changed,        se a jogada aconteceu
 *   points,         pontos ganhos (para o "+N" na tela)
 *   transitions,    movimento de cada peça (para animar)
 *   merges,         fusões (para o efeito "pop")
 *   spawned         peça que nasceu, ou null
 * }}
 */
export function applyMove(state, direction, rng) {
  const nothing = { state, changed: false, points: 0, transitions: [], merges: [], spawned: null };
  if (!canPlay(state)) return nothing;

  const result = move(state.grid, direction);
  if (!result.moved) return nothing;

  const { grid, tile } = spawnTile(result.grid, rng);

  const newState = {
    ...state,
    grid,
    score: state.score + result.points,
    won: state.won || hasTileAtLeast(grid, targetOf(state)),
    over: !canMove(grid),
    previous: {
      grid: state.grid,
      score: state.score,
      won: state.won,
      over: state.over,
    },
  };

  return {
    state: newState,
    changed: true,
    points: result.points,
    transitions: result.transitions,
    merges: result.merges,
    spawned: tile,
  };
}

/** O botão "Desfazer" deve estar ativo? */
export function canUndo(state) {
  return state.previous !== null;
}

/**
 * Volta 1 jogada. Só existe 1 nível: depois de desfazer, é preciso jogar
 * de novo para poder desfazer outra vez.
 * keepPlaying não é restaurado de propósito: se o jogador já escolheu
 * continuar, não faz sentido mostrar a tela de vitória de novo.
 */
export function undo(state) {
  if (!canUndo(state)) return state;
  return { ...state, ...state.previous, previous: null };
}

/**
 * Fim por tempo (modo Contra o tempo): a partida para como numa derrota,
 * mas marcada com timeUp para a tela mostrar "Tempo esgotado".
 */
export function endByTime(state) {
  if (state.over) return state;
  return { ...state, over: true, timeUp: true };
}

/** "Continuar jogando" depois de formar 2048. */
export function continuePlaying(state) {
  return { ...state, keepPlaying: true };
}
