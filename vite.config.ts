import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { ProxyOptions } from 'vite';
import { defineConfig } from 'vite';

/**
 * Upstream auth sets Secure HttpOnly refresh cookies for the API host.
 * Rewrite them for same-origin http://127.0.0.1 development via the Vite proxy.
 */
function configureApiProxy(): NonNullable<ProxyOptions['configure']> {
  return (proxy) => {
    // Stale keep-alive TLS sockets to the remote API often surface as "socket hang up".
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('Connection', 'close');
    });
    proxy.on('proxyRes', (proxyRes) => {
      const raw = proxyRes.headers['set-cookie'];
      if (!raw) return;
      const cookies = Array.isArray(raw) ? raw : [raw];
      proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
        cookie
          .replace(/;\s*Domain=[^;]*/gi, '')
          .replace(/;\s*Secure/gi, '')
          .replace(/;\s*SameSite=None/gi, '; SameSite=Lax'),
      );
    });
  };
}

const remoteApiProxy: ProxyOptions = {
  target: 'https://api.karboard.fpna.ir',
  changeOrigin: true,
  secure: true,
  // Multipart background uploads and slow API responses need more than the Vite default.
  timeout: 120_000,
  proxyTimeout: 120_000,
  configure: configureApiProxy(),
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    // Same-origin API and captcha requests during local development.
    // Production CORS and authentication remain backend responsibilities.
    proxy: {
      '/api': remoteApiProxy,
      // django-simple-captcha serves images outside /api.
      '/captcha': remoteApiProxy,
    },
  },
  preview: { host: '127.0.0.1', strictPort: true },
});
