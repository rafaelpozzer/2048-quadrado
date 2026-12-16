// Durações das animações e a preferência "reduzir movimento" do sistema.
//
// As durações ficam aqui (e não só no CSS) porque o JavaScript precisa saber
// quando o deslizar termina. O board.js repassa esses valores ao CSS como
// variáveis, então existe um único lugar para mudá-las.

export const SLIDE_MS = 110; // peças deslizando
export const POP_MS = 150; // "pop" da fusão
export const APPEAR_MS = 150; // peça nova surgindo
export const SCORE_GAIN_MS = 650; // "+N" subindo sobre a pontuação

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

/** true se o usuário pediu ao sistema para reduzir animações. */
export function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}
