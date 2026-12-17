// Cronômetro regressivo do modo Contra o tempo.
//
// Em vez de "contar segundos" com setInterval (que atrasa se o navegador
// estiver ocupado), guardamos o horário em que o tempo acaba (deadline) e,
// a cada atualização, calculamos quanto falta: deadline - agora.

const UPDATE_EVERY_MS = 200;

/**
 * @param handlers { onTick(remainingMs), onEnd() }
 */
export function createCountdown({ onTick, onEnd }) {
  let remaining = 0; // tempo que falta quando está parado
  let deadline = null; // horário do fim quando está correndo
  let interval = null;

  function stopInterval() {
    clearInterval(interval);
    interval = null;
    deadline = null;
  }

  function tick() {
    remaining = Math.max(0, deadline - Date.now());
    onTick(remaining);
    if (remaining === 0) {
      stopInterval();
      onEnd();
    }
  }

  return {
    /** Para e define quanto tempo falta (sem começar a contar). */
    set(ms) {
      stopInterval();
      remaining = ms;
      onTick(remaining);
    },

    /** Começa (ou continua) a contar. */
    start() {
      if (interval !== null || remaining <= 0) return;
      deadline = Date.now() + remaining;
      interval = setInterval(tick, UPDATE_EVERY_MS);
    },

    /** Pausa, guardando o tempo que falta. */
    pause() {
      if (interval === null) return;
      remaining = Math.max(0, deadline - Date.now());
      stopInterval();
      onTick(remaining);
    },

    get remaining() {
      return interval !== null ? Math.max(0, deadline - Date.now()) : remaining;
    },

    get running() {
      return interval !== null;
    },
  };
}
