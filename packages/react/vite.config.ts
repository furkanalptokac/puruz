import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.tsx'),
      name: 'PuruzReact',
      fileName: (format) => `puruz-react.${format}.js`,
      formats: ['es'],
    },
    rollupOptions: {
      external: ['react', 'react/jsx-runtime', '@puruz/widget'],
    },
    minify: 'esbuild',
    sourcemap: true,
  },
});
