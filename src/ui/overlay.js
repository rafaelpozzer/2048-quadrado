// Telas de vitória e de derrota, que aparecem por cima do tabuleiro.

/**
 * @param elements  elementos do HTML (overlay, título e os dois botões)
 * @param handlers  { onContinue, onNewGame } — o que fazer em cada botão
 */
export function createOverlay({ overlay, title, continueButton, newGameButton }, { onContinue, onNewGame }) {
  continueButton.addEventListener('click', onContinue);
  newGameButton.addEventListener('click', onNewGame);

  // Guarda o que está aparecendo para não refazer (e não roubar o foco) à toa.
  let current = null;

  function show(kind, text, showContinue) {
    if (current === kind) return;
    current = kind;
    title.textContent = text;
    continueButton.hidden = !showContinue;
    overlay.hidden = false;
    // Foco no primeiro botão: dá para escolher só com Enter / Tab.
    (showContinue ? continueButton : newGameButton).focus();
  }

  return {
    showWin() {
      show('win', 'Você chegou a 2048!', true);
    },
    showGameOver() {
      show('over', 'Fim de jogo', false);
    },
    hide() {
      current = null;
      overlay.hidden = true;
    },
  };
}
