// HUD: placar (pontos e recorde), botão de desfazer e anúncios para
// leitores de tela.

import { SCORE_GAIN_MS, prefersReducedMotion } from './motion.js';

export function createHud({ score, best, undoButton, announcer }) {
  return {
    setScore(value) {
      score.textContent = value;
    },

    setBest(value) {
      best.textContent = value;
    },

    setUndoEnabled(enabled) {
      undoButton.disabled = !enabled;
    },

    /** "+N" que sobe e some em cima da caixa de pontos. */
    showScoreGain(points) {
      if (points <= 0 || prefersReducedMotion()) return;
      const box = score.parentElement;
      // Só um "+N" por vez: em jogadas rápidas, o novo substitui o anterior.
      box.querySelectorAll('.score-gain').forEach((old) => old.remove());

      const gain = document.createElement('span');
      gain.className = 'score-gain';
      gain.textContent = `+${points}`;
      gain.setAttribute('aria-hidden', 'true'); // o leitor de tela já lê o placar
      box.append(gain);
      // Remove ao fim da animação (SCORE_GAIN_MS). Usamos um timer em vez do
      // evento animationend porque ele não dispara se a aba estiver escondida.
      setTimeout(() => gain.remove(), SCORE_GAIN_MS);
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
