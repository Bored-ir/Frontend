import { afterEach, expect, test, vi } from 'vitest';
import { createFavoritesAdapter, parseFavoriteIds } from './favorites-adapter';
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
test('device preference stores only unique positive numeric board IDs per account', () => {
  const alice = createFavoritesAdapter('1');
  alice.write([21, 22]);
  const bob = createFavoritesAdapter('2');
  expect(bob.read()).toEqual([]);
  bob.write([23]);
  expect(createFavoritesAdapter('1').read()).toEqual([21, 22]);
  expect(localStorage.getItem('karboard:favorites:v1:1')).toBe('[21,22]');
  expect(parseFavoriteIds('[1,1,0,-1,"2",{},null,3.1]')).toEqual([1]);
  expect(parseFavoriteIds('{broken')).toEqual([]);
});
test('unreliable identity and restricted storage use session-only preferences', () => {
  const session = createFavoritesAdapter(null);
  session.write([21]);
  expect(session.persistent).toBe(false);
  expect(createFavoritesAdapter(null).read()).toEqual([]);
  expect(localStorage.length).toBe(0);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const restricted = createFavoritesAdapter('1');
  restricted.write([22]);
  expect(restricted.persistent).toBe(false);
  expect(restricted.read()).toEqual([22]);
});
