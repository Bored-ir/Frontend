import { afterEach, expect, test, vi } from 'vitest';
import { apiRequest, ApiHttpError } from './http';
import { clearSession, establishSession, getAccessToken, getSession } from './session';
afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
});
function login() {
  establishSession({ access: 'synthetic-access', refresh: 'synthetic-refresh' });
}
test('bearer is sent only on protected configured API requests', async () => {
  login();
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}));
  vi.stubGlobal('fetch', fetch);
  await apiRequest('/api/boards/dashboard/', { auth: 'protected' });
  expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe(
    'Bearer synthetic-access',
  );
  await apiRequest('/api/accounts/login/', { method: 'POST' });
  expect(new Headers(fetch.mock.calls[1]?.[1]?.headers).has('Authorization')).toBe(false);
  await expect(apiRequest('https://elsewhere.example/api/', { auth: 'protected' })).rejects.toThrow(
    'root-relative',
  );
  expect(fetch).toHaveBeenCalledTimes(2);
});
test('simultaneous unauthorized reads share refresh and retry only once', async () => {
  login();
  let refreshes = 0;
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes('/refresh/')) {
      refreshes += 1;
      expect(JSON.parse(String(init?.body))).toEqual({ refresh: 'synthetic-refresh' });
      return Response.json({
        access: 'new-synthetic-access',
        refresh: 'rotated-synthetic-refresh',
      });
    }
    return new Headers(init?.headers).get('Authorization') === 'Bearer new-synthetic-access'
      ? Response.json({ saved: true })
      : Response.json({}, { status: 401 });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(
    Promise.all([
      apiRequest('/api/a/', { auth: 'protected' }),
      apiRequest('/api/b/', { auth: 'protected' }),
    ]),
  ).resolves.toEqual([{ saved: true }, { saved: true }]);
  expect(refreshes).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(5);
  expect(getAccessToken()).toBe('new-synthetic-access');
});
test('a second 401 expires the session without a refresh loop; 403 preserves it', async () => {
  login();
  const fetch = vi.fn(async (url: string) =>
    url.includes('/refresh/')
      ? Response.json({ access: 'renewed' })
      : Response.json({}, { status: 401 }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(apiRequest('/api/test/', { auth: 'protected' })).rejects.toMatchObject({
    status: 401,
  });
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(getSession().status).toBe('expired');
  login();
  fetch.mockImplementation(async () => Response.json({ detail: 'Denied' }, { status: 403 }));
  await expect(apiRequest('/api/test/', { auth: 'protected' })).rejects.toMatchObject({
    status: 403,
  });
  expect(getSession().status).toBe('authenticated');
});
test('preserves AbortError and does not retry failed writes', async () => {
  const controller = new AbortController();
  const error = new DOMException('Cancelled', 'AbortError');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw error;
    }),
  );
  await expect(apiRequest('/api/test/', { signal: controller.signal })).rejects.toBe(error);
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}, { status: 500 }));
  vi.stubGlobal('fetch', fetch);
  await expect(
    apiRequest('/api/test/', { method: 'POST', body: { name: 'X' } }),
  ).rejects.toBeInstanceOf(ApiHttpError);
  expect(fetch).toHaveBeenCalledTimes(1);
});
test('rejects old account responses and never replaces a new session with late refresh', async () => {
  login();
  let finish: ((response: Response) => void) | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    ),
  );
  const request = apiRequest('/api/test/', { auth: 'protected' });
  establishSession({ access: 'different-account', refresh: 'different-refresh' });
  finish?.(Response.json({ private: 'old' }));
  await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  expect(getAccessToken()).toBe('different-account');
});
