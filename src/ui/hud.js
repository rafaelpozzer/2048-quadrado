// HUD: placar (pontos e recorde) e anúncios para leitores de tela.

export function createHud({ score, best, announcer }) {
  return {
    setScore(value) {
      score.textContent = value;
    },
    setBest(value) {
      best.textContent = value;
    },
    /** Texto lido em voz alta por leitores de tela (aria-live). */
    announce(message) {
      // Limpar antes garante que a mesma frase seja anunciada de novo.
      announcer.textContent = '';
      requestAnimationFrame(() => {
        announcer.textContent = message;
      });
    },
  };
}
