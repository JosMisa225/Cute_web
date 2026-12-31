import { defineConfig } from 'vite';

// Rutas relativas: funciona en usuario.github.io/<repositorio>/ sin configurar nada más.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
});
