// Rankings: as 10 melhores marcas do jogador (salvas no aparelho).
//
// Cada ranking é uma lista de entradas { id, value, date, ... }:
//   id     identifica a partida: registrar a MESMA partida de novo (ex.:
//          perdeu, desfez e perdeu de novo) troca a entrada, sem duplicar
//   value  a marca (pontos, ou tempo em milissegundos)
//   date   dia da marca ("AAAA-MM-DD")
// Pontos: maior primeiro. Tempos: menor primeiro.

import { isValidDateKey } from './modes.js';

export const RANKING_SIZE = 10;

/**
 * Coloca uma entrada no ranking e devolve a lista nova (a recebida não muda).
 * @param order 'desc' (pontos: maior é melhor) ou 'asc' (tempos: menor é melhor)
 */
export function insertRanked(list, entry, order) {
  const others = list.filter((item) => item.id !== entry.id);
  const better = order === 'asc' ? (a, b) => a.value - b.value : (a, b) => b.value - a.value;
  // sort é estável: em empate, quem já estava (marca mais antiga) fica na frente.
  return [...others, entry].sort(better).slice(0, RANKING_SIZE);
}

/** Rankings vazios de uma vaga (tamanho de grade, 'daily' ou 'timed'). */
export function createEmptyRankings() {
  return { scores: [], times: [] };
}

function isValidEntry(entry) {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    typeof entry.id === 'string' &&
    Number.isInteger(entry.value) &&
    entry.value >= 0 &&
    isValidDateKey(entry.date) &&
    // target só existe no desafio diário (a meta daquele dia).
    (entry.target === undefined || Number.isInteger(entry.target))
  );
}

export function isValidRankings(rankings) {
  return (
    typeof rankings === 'object' &&
    rankings !== null &&
    ['scores', 'times'].every(
      (name) => Array.isArray(rankings[name]) && rankings[name].every(isValidEntry),
    )
  );
}

/** "0:42", "12:05" ou "1:02:03" (tempo de jogo, arredondado para baixo). */
export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
