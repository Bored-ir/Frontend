import { afterEach, expect, test, vi } from 'vitest';
import { authApi, logout } from './auth-api';
import { apiRequest } from '../../../shared/api/http';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getSession,
} from '../../../shared/api/session';
afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});
const credentials = { phone: '۰۹۱۲۰۰۰۰۰۰۰', password: 'synthetic-password', rememberMe: true };
test('documented JWT login establishes memory session and normalizes the phone', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () =>
    Response.json({ message: 'Welcome', access: 'synthetic-access' }),
  );
  vi.stubGlobal('fetch', fetch);
  expect((await authApi.login(credentials)).ok).toBe(true);
  expect(getAccessToken()).toBe('synthetic-access');
  expect(getRefreshToken()).toBeNull();
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    phone: '09120000000',
    password: credentials.password,
  });
  expect(fetch.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include' });
  expect(localStorage.getItem('access')).toBeNull();
  expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).has('Authorization')).toBe(false);
  await apiRequest('/api/boards/', { auth: 'protected' });
  expect(new Headers(fetch.mock.calls[1]?.[1]?.headers).get('Authorization')).toBe(
    'Bearer synthetic-access',
  );
  clearSession();
  await expect(apiRequest('/api/boards/', { auth: 'protected' })).rejects.toMatchObject({
    status: 401,
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});
test('login requires the documented message and access fields', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ message: 'Welcome', access: 'synthetic-access' })),
  );
  expect((await authApi.login(credentials)).ok).toBe(true);
  expect(getSession().status).toBe('authenticated');
});
test('malformed login responses clear credentials instead of retaining a previous account', async () => {
  for (const value of [
    {},
    { phone: '09120000000' },
    { message: 'Welcome' },
    { access: 'synthetic-access' },
    { message: 'Welcome', access: 123 },
    { message: 'Welcome', access: '' },
  ]) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ message: 'Welcome', access: 'previous-access' })),
    );
    expect((await authApi.login(credentials)).ok).toBe(true);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(value)),
    );
    expect((await authApi.login(credentials)).ok).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getSession().status).toBe('anonymous');
  }
});
test('a later login replaces access tokens and advances the private cache scope', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json({ message: 'Welcome', access: 'first-access' }))
    .mockResolvedValueOnce(Response.json({ message: 'Welcome', access: 'second-access' }))
    .mockImplementation(async () => Response.json([]));
  vi.stubGlobal('fetch', fetch);
  expect((await authApi.login(credentials)).ok).toBe(true);
  const firstRevision = getSession().revision;
  expect((await authApi.login({ ...credentials, phone: '09125556666' })).ok).toBe(true);
  expect(getSession().revision).toBeGreaterThan(firstRevision);
  expect(getAccessToken()).toBe('second-access');
  await apiRequest('/api/boards/', { auth: 'protected' });
  expect(new Headers(fetch.mock.calls.at(-1)?.[1]?.headers).get('Authorization')).toBe(
    'Bearer second-access',
  );
});
test('logout clears the cookie-backed session even on network failure', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ message: 'Welcome', access: 'synthetic-access' })),
  );
  await authApi.login(credentials);
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).has('Authorization')).toBe(false);
    expect(init).toMatchObject({ credentials: 'include', method: 'POST' });
    throw new TypeError('offline');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(logout()).rejects.toThrow('Network error');
  expect(getSession().status).toBe('anonymous');
  expect(getAccessToken()).toBeNull();
});

test('a delayed logout cannot clear a newer account session', async () => {
  const { establishSession } = await import('../../../shared/api/session');
  establishSession({ access: 'old-access' });
  let finish: (response: Response) => void = () => {};
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    ),
  );
  const pending = logout();
  establishSession({ access: 'new-access' });
  finish(Response.json({ message: 'Logged out' }));
  await pending;
  expect(getAccessToken()).toBe('new-access');
  expect(getSession().status).toBe('authenticated');
});
