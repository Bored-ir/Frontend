import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    // Same-origin API and captcha requests during local development.
    // Production CORS and authentication remain backend responsibilities.
    proxy: {
      '/api': {
        target: 'https://api.karboard.fpna.ir',
        changeOrigin: true,
      },
      // django-simple-captcha serves images outside /api.
      '/captcha': {
        target: 'https://api.karboard.fpna.ir',
        changeOrigin: true,
      },
    },
  },
  preview: { host: '127.0.0.1', strictPort: true },
});
