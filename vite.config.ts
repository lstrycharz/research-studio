import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import devServer from '@hono/vite-dev-server';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    devServer({
      entry: 'server/index.ts',
      exclude: [
        /^\/@.+$/,
        /^\/favicon\.ico$/,
        /^\/(public|assets|static)\/.+/,
        /^\/node_modules\/.*/,
        /\?import$/,
        /\?worker$/,
        /\.(svg|png|jpg|jpeg|gif|webp|ico|css|tsx|ts|jsx|js|mjs|map)($|\?)/,
        /^\/$/,
        /^\/p\//,
        /^\/settings/,
      ],
    }),
  ],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'shared'),
      '@server': path.resolve(__dirname, 'server'),
      '@client': path.resolve(__dirname, 'client'),
    },
  },
  server: {
    port: 5173,
  },
});
