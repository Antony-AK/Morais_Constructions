import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 900 },
  server: {
    proxy: {
      '/api': {
        target: 'https://morais-constructions-hooy.onrender.com',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'https://morais-constructions-hooy.onrender.com',
        changeOrigin: true,
      },
    },
  },
});
