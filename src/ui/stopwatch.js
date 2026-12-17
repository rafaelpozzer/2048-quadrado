// Cronômetro progressivo: mede o tempo de JOGO de uma partida (para o
// ranking de "tempo até 2048" e o tempo até a meta do desafio diário).
//
// Ele só corre enquanto o jogador está jogando: começa na jogada e para
// quando o jogador sai da tela do jogo, troca de aba ou a partida para.

export function createStopwatch() {
  let saved = 0; // tempo acumulado até a última pausa
  let since = null; // quando começou a correr (null = parado)

  return {
    /** Para e define o tempo acumulado. */
    set(ms) {
      saved = ms;
      since = null;
    },

    start() {
      if (since === null) since = Date.now();
    },

    pause() {
      if (since === null) return;
      saved += Date.now() - since;
      since = null;
    },

    get running() {
      return since !== null;
    },

    /** Tempo total em milissegundos (inteiro). */
    get elapsed() {
      return Math.round(saved + (since === null ? 0 : Date.now() - since));
    },
  };
}
