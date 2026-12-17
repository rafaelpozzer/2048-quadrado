// Gerador de números pseudoaleatórios com "semente" (seed).
//
// Por que não usar Math.random() direto? Porque com uma seed fixa a sequência
// de números é sempre a mesma, e isso torna os testes determinísticos: o mesmo
// teste sempre gera as mesmas peças nas mesmas posições.
//
// O algoritmo é o "mulberry32": curto, rápido e bom o bastante para um jogo.

/**
 * Cria um gerador. Cada chamada da função devolvida retorna um número em [0, 1).
 *
 * O gerador conta quantas vezes foi chamado (rng.calls). Com isso dá para
 * "retomar" uma sequência: createRng(seed, n) continua exatamente de onde
 * um gerador com a mesma seed parou depois de n chamadas. O desafio diário
 * usa isso para continuar a mesma sequência de peças depois de recarregar.
 *
 * @param {number} seed número inteiro qualquer
 * @param {number} skip quantos números pular no começo (padrão: 0)
 * @returns {(() => number) & { calls: number }}
 */
export function createRng(seed, skip = 0) {
  let state = seed >>> 0; // força a seed a ser um inteiro de 32 bits sem sinal

  function rng() {
    rng.calls++;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  rng.calls = 0;

  for (let i = 0; i < skip; i++) rng();
  return rng;
}

/** Seed aleatória, para as partidas de verdade (fora dos testes). */
export function randomSeed() {
  return Math.floor(Math.random() * 4294967296);
}
