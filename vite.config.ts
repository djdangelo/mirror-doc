import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

// Alias de capa; deben coincidir con "paths" de tsconfig.base.json.
const LAYER_ALIASES = {
  '@domain': './src/domain',
  '@application': './src/application',
  '@infrastructure': './src/infrastructure',
  '@shared': './src/shared',
  '@presentation': './src/presentation',
  '@tests': './tests',
};

const alias = Object.fromEntries(
  Object.entries(LAYER_ALIASES).map(([name, folder]) => [
    name,
    fileURLToPath(new URL(folder, import.meta.url)),
  ]),
);

export default defineConfig({
  // Rutas relativas para que el build funcione bajo el subdirectorio de GitHub Pages.
  base: './',
  plugins: [tailwindcss()],
  resolve: { alias },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
  },
});
