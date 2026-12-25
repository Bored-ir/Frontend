import { expect, test } from 'vitest';

import { localhostDevHref } from './dev-localhost-origin';

test('rewrites the Vite loopback IP to localhost and keeps the path', () => {
  expect(localhostDevHref('http://127.0.0.1:5173/signup?lang=fa')).toBe(
    'http://localhost:5173/signup?lang=fa',
  );
  expect(localhostDevHref('http://localhost:5173/signup')).toBeNull();
});
