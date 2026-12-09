import { resolve } from 'path';
import { defineConfig } from 'vite';

// GitHub Pages "project site" : le site est servi sous /<repo>/
const base = process.env.BASE_URL ?? '/sveltia-lexical-dsfr-demo/';

export default defineConfig({
  base,
  resolve: {
    alias: {
      // markdown-it-dsfr (CJS vendorisé) fait require('markdown-it-anchor') :
      // sans alias, Vite résout le build ESM (.mjs) et le require() reçoit un
      // namespace { default } sans .permalink → crash. On force le build CJS.
      'markdown-it-anchor': resolve(
        __dirname,
        'node_modules/markdown-it-anchor/dist/markdownItAnchor.js'
      ),
    },
  },
  build: {
    target: 'es2022', // OPFS + top-level await côté front
    // markdown-it-dsfr est un dep CJS vendored via file:vendor/*.tgz (copié
    // dans node_modules par npm ci)
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
      },
    },
  },
  optimizeDeps: {
    include: ['markdown-it-dsfr'],
  },
});
