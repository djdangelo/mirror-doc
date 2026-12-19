import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas para que el build funcione bajo el subdirectorio de GitHub Pages.
  base: './',
  plugins: [tailwindcss()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
  },
});
