// Telas por cima do tabuleiro (vitória, derrota, tempo esgotado, fim do
// desafio diário). Cada tela tem um título, um texto opcional e botões.

/**
 * @param elements { overlay, title, text, actions } — elementos do HTML
 */
export function createOverlay({ overlay, title, text, actions }) {
  // Qual tela está aparecendo. Evita refazer a mesma tela (e roubar o foco).
  let currentKey = null;

  return {
    /**
     * Mostra uma tela.
     * @param key     identificador da tela (ex.: '4:over'); mesma key = não refaz
     * @param content { title, text?, buttons: [{ label, onClick }], solid? }
     *                o primeiro botão é o principal e recebe o foco;
     *                solid esconde o tabuleiro por completo (usado na pausa,
     *                para ninguém pensar na jogada com o relógio parado)
     */
    show(key, content) {
      if (currentKey === key) return;
      currentKey = key;
      overlay.classList.toggle('overlay-solid', Boolean(content.solid));

      title.textContent = content.title;
      text.textContent = content.text ?? '';
      text.hidden = !content.text;

      actions.replaceChildren(
        ...content.buttons.map(({ label, onClick }, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = index === 0 ? 'button' : 'button button-secondary';
          button.textContent = label;
          button.addEventListener('click', onClick);
          return button;
        }),
      );

      overlay.hidden = false;
      // Foco no botão principal: dá para escolher só com Enter / Tab.
      actions.firstElementChild?.focus();
    },

    hide() {
      currentKey = null;
      overlay.hidden = true;
    },
  };
}
