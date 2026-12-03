import { afterEach, expect, test, vi } from 'vitest';

import { apiRequest, ApiHttpError } from './http';
import { clearSession, establishSession, getAccessToken, getSession } from './session';
import { resolveApiBaseUrl } from '../config/env';

const fetchMock = vi.fn<typeof globalThis.fetch>();

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
  vi.useRealTimers();
  fetchMock.mockReset();
});

function login() {
  establishSession('synthetic-access');
}

function response(body = '{}', status = 200) {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response(status === 204 ? null : body, { status }));
  vi.stubGlobal('fetch', fetchMock);
}

test('startup shares one refresh and blocks protected requests until it restores the session', async () => {
  vi.resetModules();
  const { apiRequest, restoreSession } = await import('./http');
  const { getSession } = await import('./session');
  let finishRefresh: (response: Response) => void = () => {};
  const pendingRefresh = new Promise<Response>((resolve) => {
    finishRefresh = resolve;
  });
  const fetch = vi.fn<typeof globalThis.fetch>().mockReturnValueOnce(pendingRefresh);
  fetch.mockImplementation(async () => Response.json({ boards: [] }));
  vi.stubGlobal('fetch', fetch);

  const startup = restoreSession();
  const protectedRequest = apiRequest('/api/boards/', { auth: 'protected' });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]?.[0]).toBe('/api/accounts/refresh/');
  expect(getSession().status).toBe('restoring');

  finishRefresh(Response.json({ access: 'restored-access' }));
  await expect(protectedRequest).resolves.toEqual({ boards: [] });
  await startup;
  await restoreSession();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(new Headers(fetch.mock.calls[1]?.[1]?.headers).get('Authorization')).toBe(
    'Bearer restored-access',
  );
});

test('resolves public origin configuration and rejects credentials or unsupported URLs', () => {
  expect(resolveApiBaseUrl('')).toBe('');
  expect(resolveApiBaseUrl('https://example.com/')).toBe('https://example.com');

  for (const value of [
    'javascript:alert(1)',
    'https://a:b@example.com',
    'https://example.com/path',
  ]) {
    expect(() => resolveApiBaseUrl(value)).toThrow();
  }
});

test('serializes JSON, methods and query parameters; includes cookies and optional Bearer', async () => {
  login();
  response();

  await apiRequest('/api/boards/', {
    method: 'PATCH',
    body: { name: 'برد' },
    auth: 'protected',
    query: {
      search: 'a & ب',
      story_point: 0,
      category: '',
      absent: null,
    },
  });

  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

  expect(url).toBe('/api/boards/?search=a+%26+%D8%A8&story_point=0');

  expect(init).toMatchObject({
    method: 'PATCH',
    credentials: 'include',
    body: '{"name":"برد"}',
  });

  expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-access');
});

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

test('public requests do not send authorization', async () => {
  login();
  response();

  await apiRequest('/api/public/', { auth: 'public' });

  expect(new Headers(fetchMock.mock.calls.at(-1)?.[1]?.headers).has('Authorization')).toBe(false);
});

test.each([204, 200])('accepts empty successful response (%s)', async (status) => {
  response('', status);

  expect(await apiRequest('/api/test/', { auth: 'public' })).toBeUndefined();
});

test.each([400, 401, 403, 404, 409, 500])('normalizes HTTP %s responses', async (status) => {
  response('{"detail":"failure"}', status);

  await expect(apiRequest('/api/test/', { auth: 'public' })).rejects.toMatchObject({
    status,
  });
});

test('rejects invalid success JSON and network errors', async () => {
  response('<html>not json</html>');

  await expect(apiRequest('/api/test/', { auth: 'public' })).rejects.toBeInstanceOf(Error);

  fetchMock.mockRejectedValue(new TypeError('offline'));

  await expect(apiRequest('/api/test/', { auth: 'public' })).rejects.toBeInstanceOf(Error);
});

test('simultaneous unauthorized reads share refresh and retry only once', async () => {
  login();

  let refreshes = 0;

  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes('/refresh/')) {
      refreshes += 1;

      expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
      expect(init?.body).toBeUndefined();
      expect(new Headers(init?.headers).has('Authorization')).toBe(false);
      expect(new Headers(init?.headers).has('Content-Type')).toBe(false);

      return Response.json({ access: 'new-synthetic-access' });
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
    apiRequest('/api/test/', {
      method: 'POST',
      body: { name: 'X' },
      auth: 'public',
    }),
  ).rejects.toBeInstanceOf(ApiHttpError);

  expect(fetch).toHaveBeenCalledTimes(1);
});

test('propagates timeout signals to native fetch', async () => {
  vi.useFakeTimers();

  const fetch = vi.fn<typeof globalThis.fetch>(
    (_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true },
        );
      }),
  );

  vi.stubGlobal('fetch', fetch);

  const timeout = apiRequest('/api/test/', {
    auth: 'public',
    timeoutMs: 20,
  });

  const assertion = expect(timeout).rejects.toMatchObject({
    kind: 'timeout',
  });

  await vi.advanceTimersByTimeAsync(21);
  await assertion;
});

test('rejects responses from an old account without replacing the new session', async () => {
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

  establishSession('different-account');

  finish?.(Response.json({ private: 'old' }));

  await expect(request).rejects.toMatchObject({
    name: 'AbortError',
  });

  expect(getAccessToken()).toBe('different-account');
});

test('downloads authenticated CSV after refresh with original bytes and keeps JSON and empty responses', async () => {
  login();
  const bytes = new TextEncoder().encode(
    '\ufeffDate,Member,Estimated,Done,Description\r\n2026-11-25,Sara,,0,\r\n',
  );
  const fetch = vi.fn<typeof globalThis.fetch>();
  fetch.mockResolvedValueOnce(Response.json({ detail: 'Expired' }, { status: 401 }));
  fetch.mockResolvedValueOnce(Response.json({ access: 'renewed' }));
  fetch.mockResolvedValueOnce(
    new Response(bytes, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } }),
  );
  fetch.mockResolvedValueOnce(Response.json({ ok: true }));
  fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetch);
  const path = '/api/burndown/boards/3/export.csv';
  const result = await apiRequest(path, {
    auth: 'protected',
    response: 'csv',
    query: { sprint_number: 2, member_id: 5 },
  });
  if (!(result instanceof Blob)) throw new Error('Expected a CSV blob');
  expect(result.type).toBe('text/csv;charset=utf-8');
  const downloaded = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      reader.result instanceof ArrayBuffer ? resolve(reader.result) : reject(reader.error);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(result);
  });
  expect(Array.from(new Uint8Array(downloaded))).toEqual(Array.from(bytes));
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    path + '?sprint_number=2&member_id=5',
    '/api/accounts/refresh/',
    path + '?sprint_number=2&member_id=5',
  ]);
  expect(new Headers(fetch.mock.calls[2]?.[1]?.headers).get('Accept')).toBe(
    'text/csv, application/json',
  );
  await expect(apiRequest('/api/test/', { auth: 'protected' })).resolves.toEqual({ ok: true });
  await expect(
    apiRequest('/api/test/', { auth: 'protected', method: 'DELETE' }),
  ).resolves.toBeUndefined();
});

test('preserves JSON denial, aborts stale CSV downloads and rejects an unexpected success MIME type', async () => {
  login();
  const path = '/api/burndown/boards/3/export.csv';
  const options = { auth: 'protected', response: 'csv' } as const;
  response('{"detail":"Burndown is disabled"}', 403);
  await expect(apiRequest(path, options)).rejects.toMatchObject({
    status: 403,
    body: { detail: 'Burndown is disabled' },
  });
  response('{"detail":"Not CSV"}');
  await expect(apiRequest(path, options)).rejects.toMatchObject({ kind: 'invalid-response' });
  const controller = new AbortController();
  const request = apiRequest(path, { ...options, signal: controller.signal });
  controller.abort();
  await expect(request).rejects.toMatchObject({ name: 'AbortError' });
});
