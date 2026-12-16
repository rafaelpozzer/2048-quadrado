// Configuração do Vite (servidor/build) e do Vitest (testes) num lugar só.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Os testes ficam fora de src/ para separar código do jogo e verificação.
    include: ['tests/**/*.test.js'],
  },
});
