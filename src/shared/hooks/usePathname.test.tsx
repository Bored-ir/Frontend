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
