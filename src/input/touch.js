// Gestos de deslizar (swipe) no celular — e arrastar com o mouse, de brinde.
//
// Usamos Pointer Events, que tratam dedo, caneta e mouse do mesmo jeito.
// O CSS do tabuleiro tem "touch-action: none", que impede a página de rolar
// enquanto o dedo desliza sobre ele.

/** Distância mínima (px) para contar como swipe; menos que isso é um toque. */
export const SWIPE_MIN_DISTANCE = 30;

/**
 * Converte o deslocamento do dedo numa direção (função pura, testável).
 * O eixo com o maior deslocamento vence; abaixo do limiar, devolve null.
 * Lembrete: no navegador, y cresce para BAIXO.
 */
export function directionFromDelta(dx, dy, minDistance = SWIPE_MIN_DISTANCE) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < minDistance) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** Chama onDirection(direção) a cada swipe sobre `element`. */
export function listenSwipe(element, onDirection) {
  let start = null;

  element.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return; // ignora o segundo dedo
    // Toques em botões (ex.: tela de vitória) devem continuar sendo cliques.
    if (event.target.closest('button')) return;
    start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    // Continua recebendo o gesto mesmo se o dedo sair do tabuleiro.
    element.setPointerCapture(event.pointerId);
  });

  element.addEventListener('pointerup', (event) => {
    if (!start || event.pointerId !== start.id) return;
    const direction = directionFromDelta(event.clientX - start.x, event.clientY - start.y);
    start = null;
    if (direction) onDirection(direction);
  });

  element.addEventListener('pointercancel', () => {
    start = null;
  });
}
