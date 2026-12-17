// Abas de modo de jogo: Clássico · Diário · 3 minutos.

import { GAME_MODES } from '../logic/modes.js';

/**
 * Cria os botões dentro de `container` e devolve { select(modeId) }.
 * aria-pressed diz aos leitores de tela qual aba está ativa.
 */
export function createModeTabs(container, onChange) {
  const buttons = GAME_MODES.map(({ id, name }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mode-tab';
    button.textContent = name;
    button.dataset.mode = id;
    button.addEventListener('click', () => onChange(id));
    return button;
  });
  container.replaceChildren(...buttons);

  return {
    select(modeId) {
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.mode === modeId));
      });
    },
  };
}
