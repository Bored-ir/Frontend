import { afterEach, expect, test, vi } from 'vitest';
import { authApi, logout } from './auth-api';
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
});
test('old phone-only response and missing refresh never report login success', async () => {
  for (const value of [
    { phone: '09120000000' },
    { message: 'Welcome', access: 'synthetic-access' },
  ]) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(value)),
    );
    expect((await authApi.login(credentials)).ok).toBe(false);
    expect(getAccessToken()).toBeNull();
  }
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
