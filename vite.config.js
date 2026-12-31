import { defineConfig } from 'vite';

// Incluye los estilos y el código dentro de index.html. Así una copia guardada en el
// celular nunca queda sin diseño al publicar cambios o si se corta la conexión.
function inlineAssets() {
  return {
    name: 'inline-assets',
    enforce: 'post',
    apply: 'build',
    generateBundle(_, bundle) {
      const page = bundle['index.html'];
      const take = (fileName) => {
        const file = bundle[fileName];
        if (!file) this.error(`No se encontró ${fileName} para incluirlo en la página.`);
        delete bundle[fileName];
        return String(file.code ?? file.source);
      };
      page.source = String(page.source)
        .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_match, name) => {
          const css = take(name).replace(/url\((["']?)\.\//g, 'url($1./assets/');
          return `<style>${css}</style>`;
        })
        .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_match, name) => {
          const code = take(name).replace(/<\/script/gi, '<\\/script');
          return `<script type="module">${code}</script>`;
        });
      if (/<(script|link)[^>]*\.\/assets\//.test(page.source)) this.error('Quedaron archivos sin incluir en la página.');
    },
  };
}

// Rutas relativas: funciona en usuario.github.io/<repositorio>/ sin configurar nada más.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0, modulePreload: false },
  plugins: [inlineAssets()],
});
