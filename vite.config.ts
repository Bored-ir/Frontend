import { seo } from './scripts/seo.ts';
import { boardPreload } from './scripts/board-preload.ts';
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
  plugins: [
    {
      name: 'production-tailwind-sources',
      apply: 'build',
      enforce: 'pre',
      transform(code, id) {
        if (
          !id.endsWith('/app/styles/global.css') ||
          this.environment.config.define?.['import.meta.env.DEV'] === 'true'
        )
          return;
        // The separate gallery preview build still needs its example-only utilities.
        return (
          code +
          `
          @source not '../pages/*KitDemoPage.tsx';
          @source not '../pages/*Examples.tsx';
          @source not '../pages/*-preview';
          @source not '../../features/*/dev';
          `
        );
      },
    },
    react(),
    tailwindcss(),
    boardPreload(),
    seo(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'validation-classic', test: /node_modules\/zod\/v4\/classic\//, priority: 1 },
            { name: 'validation', test: /node_modules\/zod\// },
            { name: 'query', test: /node_modules\/@tanstack\// },
            { name: 'drag', test: /node_modules\/(@dnd-kit|@preact)\// },
            // Keep related dialogs and OTP forms lazy while sharing their module overhead.
            {
              name: 'auth-forms',
              test: /\/auth\/(components\/(signup|reset-password)|hooks\/use(Signup|ResetPassword))/,
            },
            {
              name: 'board-settings',
              test: /\/boards\/components\/settings\/(Board(Archive|Visibility|Collaborators|Export)|EditBoard|DeleteBoard)Modal\.tsx$/,
            },
            // Combine frequently shared primitives without pulling every overlay into login.
            { name: 'common', test: /\/src\/shared\//, minShareCount: 8 },
          ],
        },
      },
    },
  },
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
