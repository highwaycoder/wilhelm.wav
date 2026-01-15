import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@strudel/core': resolve(__dirname, '../strudel/packages/core'),
      '@strudel/webaudio': resolve(__dirname, '../strudel/packages/webaudio'),
      '@strudel/superdough': resolve(__dirname, '../strudel/packages/superdough'),
    },
  },
  server: {
    port: 3000,
  },
  optimizeDeps: {
    exclude: ['@strudel/core', '@strudel/webaudio', '@strudel/superdough'],
  },
});
