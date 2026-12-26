import { render, screen } from '@testing-library/react';
import { CancelledError } from '@tanstack/react-query';
import { afterEach, expect, test, vi } from 'vitest';
import { AppErrorBoundary } from './AppErrorBoundary';
import { ApiError, ApiHttpError } from '../shared/api/http';
import { createQueryClient } from '../shared/api/query-client';
import { resolveMonitoring, monitoringConfig } from '../shared/config/env';
import { monitoringMeta, reportFailure } from '../shared/monitoring/report';
import { reactErrorHandlers, startMonitoring } from '../shared/monitoring/sentry';

const origin = 'https://monitoring.invalid';
const build = {
  PROD: true,
  MODE: 'production',
  VITE_SENTRY_DSN: 'https://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@ingest.invalid/1',
  VITE_SENTRY_ENVIRONMENT: 'staging',
  VITE_SENTRY_RELEASE: 'b'.repeat(40),
  VITE_SENTRY_ORIGIN: origin,
};
const fetchMock = vi.fn<typeof fetch>();
let stop: (() => void) | undefined;

function enable() {
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  stop = startMonitoring(resolveMonitoring(build, origin));
}

afterEach(() => {
  stop?.();
  stop = undefined;
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

test('requires a matching deployment and a public DSN with a revision', () => {
  expect(monitoringConfig()).toBeUndefined();
  expect(resolveMonitoring(build, 'https://other.invalid')).toBeUndefined();
  for (const change of [
    { PROD: false },
    { DEV: true },
    { MODE: 'test' },
    { VITE_SENTRY_DSN: '' },
    { VITE_SENTRY_DSN: build.VITE_SENTRY_DSN.replace('@', ':password@') },
    { VITE_SENTRY_DSN: build.VITE_SENTRY_DSN + '?token=private' },
    { VITE_SENTRY_ENVIRONMENT: 'preview' },
    { VITE_SENTRY_RELEASE: 'latest' },
  ])
    expect(resolveMonitoring({ ...build, ...change }, origin)).toBeUndefined();
  expect(startMonitoring(undefined)).toBeUndefined();
});

test('only one safe envelope leaves the real SDK for a caught render and overlapping global error', async () => {
  enable();
  const privateText =
    'eyJ.fake.jwt cookie=abc +989123456789 a@example.invalid password=secret otp=1234 board private task comment https://example.invalid/42?invite=abc#reset';
  const error = Object.assign(new TypeError(privateText), {
    request: { headers: { authorization: privateText }, body: privateText },
    response: { data: privateText },
    stack: privateText,
    user: privateText,
    attachments: [privateText],
  });
  function Broken(): never {
    throw error;
  }
  render(
    <AppErrorBoundary locale="en">
      <Broken />
    </AppErrorBoundary>,
    { onCaughtError: reactErrorHandlers.onCaughtError },
  );
  expect(screen.getByRole('heading')).toHaveFocus();
  window.dispatchEvent(new ErrorEvent('error', { error, message: privateText }));
  await vi.dynamicImportSettled();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0] ?? [];
  expect(String(url)).toMatch(/^https:\/\/ingest\.invalid\/api\/1\/envelope\//);
  expect(options).toMatchObject({
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
  });
  const body = String(options?.body);
  expect(body).not.toMatch(
    /private|secret|jwt|otp=1234|example|cookie|reset|authorization|https:/i,
  );
  expect(body.split('\n').map((line) => JSON.parse(line))).toEqual([
    { event_id: expect.any(String), sent_at: expect.any(String) },
    { type: 'event' },
    {
      event_id: expect.any(String),
      timestamp: expect.any(Number),
      environment: 'staging',
      release: build.VITE_SENTRY_RELEASE,
      level: 'error',
      platform: 'javascript',
      tags: { service: 'frontend', source: 'render', category: 'TypeError' },
      fingerprint: ['render', 'TypeError', ''],
      exception: { values: [{ type: 'TypeError', value: 'render' }] },
    },
  ]);
});

test('root exceptions are fatal and mutation failures remain rejected', async () => {
  enable();
  reactErrorHandlers.onUncaughtError(new Error('private'));
  const client = createQueryClient();
  const failure = new ApiError('private', 500);
  const mutationFn = vi.fn(async () => {
    throw failure;
  });
  const mutation = client.getMutationCache().build(client, { mutationFn });
  await expect(mutation.execute(undefined)).rejects.toBe(failure);
  expect(mutationFn).toHaveBeenCalledTimes(1);
  await vi.dynamicImportSettled();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const bodies = fetchMock.mock.calls.map(([, init]) => String(init?.body));
  expect(bodies[0]).toContain('"level":"fatal"');
  expect(bodies[1]).toContain('"source":"mutation"');
  expect(bodies.join('')).not.toContain('private');
  client.clear();
});

test('runtime and rejection listeners isolate transport failures and unsafe values', async () => {
  enable();
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  window.dispatchEvent(new ErrorEvent('error', { error: new RangeError() }));
  window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'private' }));
  reportFailure(
    new Proxy(
      {},
      {
        getPrototypeOf() {
          throw new Error();
        },
      },
    ),
    'render',
  );
  await vi.dynamicImportSettled();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls.map(([, init]) => String(init?.body)).join('')).toMatch(
    /runtime[\s\S]*rejection/,
  );
});

test('expected API errors, validation, cancellation and connectivity never reach fetch', async () => {
  enable();
  for (const status of [400, 401, 403, 404, 409, 422, 429])
    reportFailure(new ApiHttpError(status, 'input', null), 'mutation');
  reportFailure(new ApiError('fallback', 503, 'http', { fallback_provider: 'local' }), 'auth');
  reportFailure(new ApiError('offline', 0, 'network'), 'query');
  reportFailure(new ApiError('timeout', 0, 'timeout'), 'query');
  reportFailure(new DOMException('cancel', 'AbortError'), 'rejection');
  reportFailure(new DOMException('expired', 'TimeoutError'), 'runtime');
  reportFailure(Object.assign(new Error(), { name: 'AbortError' }), 'query');
  reportFailure(new CancelledError(), 'mutation');
  reportFailure(Object.assign(new Error(), { name: 'ZodError' }), 'mutation');
  await vi.dynamicImportSettled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('cross-realm cancellation is ignored but unrelated errors and lookalikes survive', async () => {
  enable();
  const frame = document.createElement('iframe');
  document.body.append(frame);
  try {
    const realm = frame.contentWindow?.window;
    if (!realm) throw new Error('No iframe realm');
    reportFailure(new realm.DOMException('private', 'AbortError'), 'rejection');
    reportFailure(Object.assign(new realm.Error(), { name: 'TimeoutError' }), 'rejection');
    await vi.dynamicImportSettled();
    expect(fetchMock).not.toHaveBeenCalled();
    reportFailure({ name: 'AbortError' }, 'rejection');
    reportFailure(new DOMException('private', 'InvalidStateError'), 'runtime');
    reportFailure(new Error('private'), 'runtime');
    reactErrorHandlers.onUncaughtError(new Error('private'));
    await vi.dynamicImportSettled();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain('private');
  } finally {
    frame.remove();
  }
});

test('only allowlisted operations separate issues and throttle repeated writes', async () => {
  enable();
  const client = createQueryClient();
  for (const meta of [
    monitoringMeta('board.update'),
    monitoringMeta('task.write'),
    monitoringMeta('board.update'),
    { operation: 'private/42?token=secret' },
  ]) {
    const mutation = client.getMutationCache().build(client, {
      meta,
      mutationKey: ['private'],
      mutationFn: async () => {
        throw new ApiError('private', 503);
      },
    });
    await expect(mutation.execute(undefined)).rejects.toBeInstanceOf(ApiError);
  }
  await vi.dynamicImportSettled();
  const bodies = fetchMock.mock.calls.map(([, init]) => String(init?.body));
  expect(bodies).toHaveLength(3);
  for (const [index, operation] of ['board.update', 'task.write'].entries()) {
    expect(bodies[index]).toContain(JSON.stringify(['mutation', 'ServerError', '503', operation]));
    expect(bodies[index]).toContain('"operation":"' + operation + '"');
  }
  expect(bodies[2]).not.toContain('operation');
  expect(bodies.join('')).not.toMatch(/private|secret|token/);
  client.clear();
});

test('query retries only report terminal failures and never disclose response content', async () => {
  enable();
  const client = createQueryClient();
  const failure = new ApiError('private', 503, 'http', { detail: 'private' });
  const queryFn = vi.fn().mockRejectedValueOnce(failure).mockResolvedValueOnce('ok');
  const options = { queryKey: ['private'], queryFn, retryDelay: 0 };
  await client.fetchQuery(options);
  await vi.dynamicImportSettled();
  expect(fetchMock).not.toHaveBeenCalled();
  queryFn.mockRejectedValue(failure);
  await expect(client.fetchQuery({ ...options, queryKey: ['other'] })).rejects.toBe(failure);
  expect(queryFn).toHaveBeenCalledTimes(4);
  reportFailure(failure, 'rejection');
  reportFailure(new ApiError('private', 503), 'query');
  reportFailure(new ApiError('private', 502, 'invalid-response'), 'session');
  await vi.dynamicImportSettled();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const serialized = JSON.stringify(fetchMock.mock.calls);
  expect(serialized).toContain('503');
  expect(serialized).toContain('InvalidResponse');
  expect(serialized).not.toContain('private');
  client.clear();
});
