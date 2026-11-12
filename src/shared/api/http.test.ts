import { afterEach, expect, test, vi } from 'vitest';
import { apiRequest, ApiError } from './http';
import { setTokenProvider, isAuthenticationRequired } from './session';
import { resolveApiBaseUrl } from '../config/env';

const fetchMock = vi.fn<typeof fetch>();
afterEach(() => {
  vi.unstubAllGlobals();
  setTokenProvider();
  vi.useRealTimers();
});
function response(body = '{}', status = 200) {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue(new Response(status === 204 ? null : body, { status }));
}
test('resolves public origin configuration and rejects credentials or unsupported URLs', () => {
  expect(resolveApiBaseUrl('')).toBe('');
  expect(resolveApiBaseUrl('https://example.com/')).toBe('https://example.com');
  for (const value of [
    'javascript:alert(1)',
    'https://a:b@example.com',
    'https://example.com/path',
  ])
    expect(() => resolveApiBaseUrl(value)).toThrow();
});
test('serializes JSON, methods and query parameters; includes cookies and optional Bearer', async () => {
  response();
  setTokenProvider(() => 'test-memory-token');
  await apiRequest('/api/boards/', {
    method: 'PATCH',
    body: { name: 'برد' },
    auth: 'protected',
    query: { search: 'a & ب', story_point: 0, category: '', absent: null },
  });
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  expect(url).toBe('/api/boards/?search=a+%26+%D8%A8&story_point=0');
  expect(init).toMatchObject({ method: 'PATCH', credentials: 'include', body: '{"name":"برد"}' });
  expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer test-memory-token');
});
test('public requests do not obtain tokens or send authorization', async () => {
  response();
  const provider = vi.fn(() => 'private');
  setTokenProvider(provider);
  await apiRequest('/api/public/', { auth: 'public' });
  expect(provider).not.toHaveBeenCalled();
  expect(new Headers(fetchMock.mock.calls.at(-1)?.[1]?.headers).has('Authorization')).toBe(false);
});
test.each([204, 200])('accepts empty successful response (%s)', async (status) => {
  response('', status);
  expect(await apiRequest('/api/test/')).toBeUndefined();
});
test.each([400, 401, 403, 404, 409, 500])(
  'normalizes HTTP %s, distinguishes invalid authentication and permission',
  async (status) => {
    response('{"detail":"failure"}', status);
    await expect(apiRequest('/api/test/', { auth: 'protected' })).rejects.toMatchObject({
      status,
      kind: 'http',
    });
    expect(isAuthenticationRequired()).toBe(status === 401);
  },
);
test('rejects invalid success JSON and network errors', async () => {
  response('<html>not json</html>');
  await expect(apiRequest('/api/test/')).rejects.toMatchObject({ kind: 'invalid-response' });
  fetchMock.mockRejectedValue(new TypeError('offline'));
  await expect(apiRequest('/api/test/')).rejects.toBeInstanceOf(ApiError);
});
test('propagates abort and timeout signals to native fetch', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url, init: RequestInit) =>
        new Promise((_resolve, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          ),
        ),
    ),
  );
  const abort = new AbortController();
  const request = apiRequest('/api/test/', { signal: abort.signal });
  abort.abort();
  await expect(request).rejects.toHaveProperty('name', 'AbortError');
  vi.useFakeTimers();
  const timeout = apiRequest('/api/test/', { timeoutMs: 20 });
  const assertion = expect(timeout).rejects.toMatchObject({ kind: 'timeout' });
  await vi.advanceTimersByTimeAsync(21);
  await assertion;
});
test('an old session response cannot invalidate a new account', async () => {
  let resolve: ((response: Response) => void) | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    ),
  );
  const old = apiRequest('/api/test/', { auth: 'protected' });
  await Promise.resolve();
  setTokenProvider(() => 'new-session');
  resolve?.(new Response('{}', { status: 401 }));
  await expect(old).rejects.toMatchObject({ status: 401 });
  expect(isAuthenticationRequired()).toBe(false);
});
