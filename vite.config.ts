import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    // Local-only proxy so the browser can call same-origin `/api` during development.
    // Production CORS/auth remain backend responsibilities.
    proxy: {
      '/api': {
        target: 'https://api.karboard.fpna.ir',
        changeOrigin: true,
      },
      // django-simple-captcha image paths are outside /api
      '/captcha': {
        target: 'https://api.karboard.fpna.ir',
        changeOrigin: true,
      },
    },
  },
  preview: { host: '127.0.0.1', strictPort: true },
});
