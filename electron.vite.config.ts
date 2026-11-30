import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import type { Plugin } from 'vite';

/** Strict Content-Security-Policy for the production renderer (the dev server needs inline scripts and websockets). */
function contentSecurityPolicy(): Plugin {
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  return {
    name: 'bb-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
    },
  };
}

export default defineConfig({
  main: {
    build: {
      // bundle everything (zod, core, problem generators) so the packaged app needs no node_modules
      externalizeDeps: false,
      rolldownOptions: {
        input: { index: resolve('src/main/index.ts') },
        // optional native speed-ups of ws; it falls back to JavaScript when they are missing
        external: ['bufferutil', 'utf-8-validate'],
      },
    },
  },
  preload: {
    build: {
      externalizeDeps: false,
      rolldownOptions: {
        input: { index: resolve('src/preload/index.ts') },
        // sandboxed preload scripts must be CommonJS
        output: { format: 'cjs', entryFileNames: '[name].cjs' },
      },
    },
  },
  renderer: {
    root: resolve('src/renderer'),
    plugins: [react(), tailwindcss(), contentSecurityPolicy()],
    resolve: {
      alias: [
        // monaco-vim imports Monaco via "monaco-editor/esm/vs/…", which the export map of
        // monaco-editor ≥ 0.53 no longer exposes; point it at the same files we use
        { find: /^monaco-editor\/esm\/vs\/(.+?)(?:\.js)?$/, replacement: resolve('node_modules/monaco-editor/esm/vs/$1.js') },
        // Monaco's LSP client is not exposed by the export map of monaco-editor either
        { find: /^bb-monaco-lsp$/, replacement: resolve('node_modules/monaco-editor/esm/external/monaco-lsp-client/out/index.js') },
        // use the ES module build, not the UMD bundle selected by the "browser" condition
        { find: /^monaco-vim$/, replacement: resolve('node_modules/monaco-vim/dist/index.mjs') },
      ],
    },
    build: {
      rolldownOptions: { input: resolve('src/renderer/index.html') },
    },
  },
});
