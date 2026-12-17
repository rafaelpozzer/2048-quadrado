// Controles de teclado: setas e WASD.
//
// Usamos event.code (a TECLA física) e não event.key (a letra digitada):
// assim WASD fica na mesma posição mesmo em teclados com outro layout.

const KEY_TO_DIRECTION = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/**
 * Chama onDirection('up' | 'down' | 'left' | 'right') a cada tecla de movimento,
 * onUndo() com Ctrl+Z (ou Cmd+Z no Mac) e onPause() com Esc ou P.
 */
export function listenKeyboard({ onDirection, onUndo, onPause }) {
  window.addEventListener('keydown', (event) => {
    // Setas dentro de um <select> servem para trocar a opção, não para jogar;
    // e com um painel (<dialog>) aberto, o jogo fica parado.
    if (event.target.closest?.('select, input, textarea, dialog')) return;

    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
      event.preventDefault();
      onUndo();
      return;
    }

    // Outros atalhos do navegador (Ctrl+A, etc.) não são jogadas.
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.code === 'Escape' || event.code === 'KeyP') {
      onPause();
      return;
    }

    const direction = KEY_TO_DIRECTION[event.code];
    if (!direction) return;

    event.preventDefault(); // impede as setas de rolarem a página
    onDirection(direction);
  });
}
