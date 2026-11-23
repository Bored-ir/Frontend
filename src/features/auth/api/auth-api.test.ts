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
    Response.json({ message: 'Welcome', access: 'synthetic-access', refresh: 'synthetic-refresh' }),
  );
  vi.stubGlobal('fetch', fetch);
  expect((await authApi.login(credentials)).ok).toBe(true);
  expect(getAccessToken()).toBe('synthetic-access');
  expect(getRefreshToken()).toBe('synthetic-refresh');
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    phone: '09120000000',
    password: credentials.password,
  });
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
test('token-only login responses establish a session without a decorative message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ access: 'synthetic-access', refresh: 'synthetic-refresh' })),
  );
  expect((await authApi.login(credentials)).ok).toBe(true);
  expect(getSession().status).toBe('authenticated');
});
test('malformed login responses clear credentials instead of retaining a previous account', async () => {
  for (const value of [
    {},
    { phone: '09120000000' },
    { message: 'Welcome', access: 'synthetic-access' },
    { access: 123, refresh: 'synthetic-refresh' },
    { access: 'synthetic-access', refresh: '' },
  ]) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ access: 'previous-access', refresh: 'previous-refresh' })),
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
test('a later login replaces both account tokens and advances the private cache scope', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json({ access: 'first-access', refresh: 'first-refresh' }))
    .mockResolvedValueOnce(Response.json({ access: 'second-access', refresh: 'second-refresh' }))
    .mockImplementation(async () => Response.json([]));
  vi.stubGlobal('fetch', fetch);
  expect((await authApi.login(credentials)).ok).toBe(true);
  const firstRevision = getSession().revision;
  expect((await authApi.login({ ...credentials, phone: '09125556666' })).ok).toBe(true);
  expect(getSession().revision).toBeGreaterThan(firstRevision);
  expect(getRefreshToken()).toBe('second-refresh');
  await apiRequest('/api/boards/', { auth: 'protected' });
  expect(new Headers(fetch.mock.calls.at(-1)?.[1]?.headers).get('Authorization')).toBe(
    'Bearer second-access',
  );
});
test('logout sends the refresh body and clears memory even on network failure', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        message: 'Welcome',
        access: 'synthetic-access',
        refresh: 'synthetic-refresh',
      }),
    ),
  );
  await authApi.login(credentials);
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    expect(JSON.parse(String(init?.body))).toEqual({ refresh: 'synthetic-refresh' });
    throw new TypeError('offline');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(logout()).rejects.toThrow('Network error');
  expect(getSession().status).toBe('anonymous');
  expect(getRefreshToken()).toBeNull();
});

test('a delayed logout cannot clear a newer account session', async () => {
  const { establishSession } = await import('../../../shared/api/session');
  establishSession({ access: 'old-access', refresh: 'old-refresh' });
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
  establishSession({ access: 'new-access', refresh: 'new-refresh' });
  finish(Response.json({ message: 'Logged out' }));
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(getAccessToken()).toBe('new-access');
  expect(getRefreshToken()).toBe('new-refresh');
});
