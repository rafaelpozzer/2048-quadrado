// Configuração do Vite (servidor/build) e do Vitest (testes) num lugar só.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Caminhos relativos no build: o jogo funciona em qualquer pasta do
  // servidor (ex.: https://usuario.github.io/2048-quadrado/), não só na raiz.
  base: './',
  test: {
    // Os testes ficam fora de src/ para separar código do jogo e verificação.
    include: ['tests/**/*.test.js'],
  },
});
