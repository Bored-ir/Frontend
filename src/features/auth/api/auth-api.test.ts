import { afterEach, expect, test, vi } from 'vitest';
import { authApi, logout } from './auth-api';
import { apiRequest } from '../../../shared/api/http';
import { bindPrivateCache, createQueryClient } from '../../../shared/api/query-client';
import {
  clearSession,
  establishSession,
  getAccessToken,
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
  expect(fetch.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', credentials: 'include' });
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
test('malformed login responses clear credentials instead of retaining a previous account', async () => {
  for (const value of [
    {},
    { phone: '09120000000' },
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
    expect(getSession().status).toBe('anonymous');
  }
});
test('a later login replaces the access token and advances the private cache scope', async () => {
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
  await apiRequest('/api/boards/', { auth: 'protected' });
  expect(new Headers(fetch.mock.calls.at(-1)?.[1]?.headers).get('Authorization')).toBe(
    'Bearer second-access',
  );
});
test('logout sends a bodyless request without a bearer and clears private data on failure', async () => {
  establishSession('expired-access');
  const client = createQueryClient();
  const unbind = bindPrivateCache(client);
  const key = ['private', getSession().revision, 'profile'];
  client.setQueryData(key, { name: 'Private profile' });
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    throw new TypeError('offline');
  });
  vi.stubGlobal('fetch', fetch);
  try {
    const pending = logout();
    expect(getAccessToken()).toBeNull();
    expect(client.getQueryData(key)).toBeUndefined();
    await expect(pending).rejects.toThrow('Network error');
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/accounts/logout/']);
    const init = fetch.mock.calls[0]?.[1];
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).has('Authorization')).toBe(false);
    expect(getSession().status).toBe('anonymous');
  } finally {
    unbind();
    client.clear();
  }
});

test('a delayed logout cannot clear a newer account session', async () => {
  establishSession('old-access');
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
  establishSession('new-access');
  finish(Response.json({ message: 'Logged out' }));
  await pending;
  expect(getAccessToken()).toBe('new-access');
});

test('logout waits for cookie rotation and rejects the late access token', async () => {
  establishSession('old-access');
  let finishRefresh: (response: Response) => void = () => {};
  const pendingRefresh = new Promise<Response>((resolve) => {
    finishRefresh = resolve;
  });
  const fetch = vi.fn<typeof globalThis.fetch>((url) => {
    if (url === '/api/accounts/refresh/') return pendingRefresh;
    if (url === '/api/accounts/logout/') return Promise.resolve(Response.json({ message: 'Bye' }));
    return Promise.resolve(Response.json({}, { status: 401 }));
  });
  vi.stubGlobal('fetch', fetch);

  const request = apiRequest('/api/boards/', { auth: 'protected' });
  const requestRejected = expect(request).rejects.toMatchObject({ name: 'AbortError' });
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const logoutPending = logout();
  expect(getAccessToken()).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(2);
  finishRefresh(Response.json({ access: 'late-access' }));

  await requestRejected;
  await logoutPending;
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/boards/',
    '/api/accounts/refresh/',
    '/api/accounts/logout/',
  ]);
  expect(getAccessToken()).toBeNull();
  expect(getSession().status).toBe('anonymous');
});

test('retries captcha once after a network failure', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(
      Response.json({ provider: 'turnstile', site_key: '0x4AAAAAAG1OTOiKOsY06pn5' }),
    );
  vi.stubGlobal('fetch', fetch);

  await expect(authApi.fetchCaptcha()).resolves.toEqual({
    ok: true,
    challenge: { provider: 'turnstile', siteKey: '0x4AAAAAAG1OTOiKOsY06pn5' },
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('parses Turnstile and local captcha challenges from the live provider field', async () => {
  const { parseCaptchaChallenge } = await import('./auth-api');
  expect(
    parseCaptchaChallenge({ provider: 'turnstile', site_key: '0x4AAAAAAG1OTOiKOsY06pn5' }),
  ).toEqual({ provider: 'turnstile', siteKey: '0x4AAAAAAG1OTOiKOsY06pn5' });
  expect(
    parseCaptchaChallenge({
      provider: 'local',
      captcha_key: 'abc',
      captcha_image: 'http://api.karboard.fpna.ir/captcha/image/abc/',
    }),
  ).toEqual({
    provider: 'local',
    captchaKey: 'abc',
    captchaImageUrl: '/captcha/image/abc/',
  });
  expect(parseCaptchaChallenge({ captcha_key: 'abc', captcha_image: '/captcha/image/abc/' })).toBe(
    null,
  );
});

test('send-otp and forgot-password post the captcha proof for the active provider', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const path = String(input);
    if (path === '/api/accounts/send-otp/' || path === '/api/accounts/password/forgot/') {
      return Response.json({ phone: '09120000000' }, { status: 201 });
    }
    return Response.json({ detail: 'Unexpected request.' }, { status: 404 });
  });
  vi.stubGlobal('fetch', fetch);

  expect(
    (
      await authApi.sendOtp({
        phone: '09120000000',
        provider: 'turnstile',
        captchaToken: 'widget-token',
      })
    ).ok,
  ).toBe(true);
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    phone: '09120000000',
    captcha_token: 'widget-token',
  });

  expect(
    (
      await authApi.forgotPassword({
        phone: '09120000000',
        provider: 'local',
        captchaKey: 'local-key',
        captchaValue: 'AB CD',
      })
    ).ok,
  ).toBe(true);
  expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toEqual({
    phone: '09120000000',
    captcha_key: 'local-key',
    captcha_value: 'ABCD',
  });
});

test('maps Turnstile unavailability to a local captcha fallback', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json(
        {
          message: 'The CAPTCHA service is temporarily unavailable. Please try again.',
          fallback_provider: 'local',
        },
        { status: 503 },
      ),
    ),
  );

  await expect(
    authApi.sendOtp({
      phone: '09120000000',
      provider: 'turnstile',
      captchaToken: 'widget-token',
    }),
  ).resolves.toEqual({
    ok: false,
    code: 'captcha_fallback',
    message: 'The CAPTCHA service is temporarily unavailable. Please try again.',
  });
});
