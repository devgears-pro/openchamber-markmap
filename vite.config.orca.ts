import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const vendor = (path: string): string =>
  fileURLToPath(new URL(`./vendor/markmap/packages/${path}/dist/index.js`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@markmap/core': vendor('core'),
      '@markmap/render': vendor('render'),
    },
  },
  build: {
    target: 'es2022',
    outDir: 'orca',
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: 'src/orca/main.ts',
      name: 'OrcaMarkmap',
      formats: ['iife'],
      fileName: () => 'main.js',
    },
  },
});
