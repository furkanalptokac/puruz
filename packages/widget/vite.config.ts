import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'Puruz',
      fileName: (format) => `puruz-widget.${format}.js`,
      formats: ['es', 'iife'],
    },
    minify: 'esbuild',
    sourcemap: true,
  },
  server: {
    port: 5174,
    strictPort: true,
    open: '/demo/index.html',
  },
});
