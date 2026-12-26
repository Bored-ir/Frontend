import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { loginDestination, navigate, parseEntityId, useLocation } from './usePathname';
test('query-only navigation is observable without a document reload and external returns are refused', () => {
  window.history.replaceState({}, '', '/boards');
  const hook = renderHook(useLocation);
  act(() => navigate('/boards?search=latest'));
  expect(hook.result.current).toBe('/boards?search=latest');
  act(() => navigate('//outside.example'));
  expect(hook.result.current).toBe('/boards?search=latest');
  window.history.replaceState({}, '', '/login?returnTo=https://outside.example');
  expect(loginDestination()).toBe('/home');
  window.history.replaceState({}, '', '/login?returnTo=%2Fworkspaces%2F10');
  expect(loginDestination()).toBe('/workspaces/10');
  window.history.replaceState({}, '', '/login?returnTo=%2Fsprint-board%3Fboard%3D42');
  expect(loginDestination()).toBe('/sprint-board?board=42');
  for (const id of ['NaN', '-1', '0', '1e3', '9007199254740992'])
    expect(parseEntityId(id)).toBeNull();
});

test('login return validation accepts only the supported nested board routes', () => {
  for (const path of [
    '/boards/12',
    '/boards/12/csv-to-card?sprint=3',
    '/boards/12/retrospective?sprint=3&lang=fa',
    '/boards/12/burndown?sprint=3',
    '/boards/12/info?sprint=2&lang=fa',
    '/boards/12/logs?sprint=3&focus=activity',
  ]) {
    window.history.replaceState({}, '', `/login?returnTo=${encodeURIComponent(path)}`);
    expect(loginDestination()).toBe(path);
  }
  for (const path of [
    '/boards/0/logs',
    '/boards/-3/logs',
    '/boards/12/roadmap',
    '/boards/12/info/extra',
    '/boards/12/logs/extra',
    '/boards/12/csv-to-card/extra',
    '//outside.example/boards/12/logs',
    '/boards/12/%2Flogs',
  ]) {
    window.history.replaceState({}, '', `/login?returnTo=${encodeURIComponent(path)}`);
    expect(loginDestination()).toBe('/home');
  }
});

test('only exact, local invitation destinations survive auth redirects', () => {
  const path = '/invite/' + '-_a'.padEnd(43, '0');
  for (const prefix of ['/login?returnTo=', '/login#returnTo=']) {
    window.history.replaceState({}, '', prefix + encodeURIComponent(path));
    expect(loginDestination()).toBe(path);
    for (const bad of [
      path + 'a',
      path.slice(0, -1),
      path + '?next=//evil.test',
      path + '#extra',
      path + '/extra',
      path + '/../home',
      '//evil.test' + path,
      '/\\evil.test' + path,
      '/%2f' + path,
      '/invite/%2e%2e/home',
      '/invite/a%2Fb',
      'https://evil.test' + path,
    ]) {
      window.history.replaceState({}, '', prefix + encodeURIComponent(bad));
      expect(loginDestination()).toBe('/home');
    }
  }
});
