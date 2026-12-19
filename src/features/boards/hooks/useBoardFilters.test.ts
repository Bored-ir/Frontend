import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { mapCard } from '../api/board-adapters';
import { testCard } from '../api/board-test-fixtures';
import { selectBoardTasks, useBoardFilters } from './useBoardFilters';

test('local search matches a public key and never interprets the database ID as a public key', () => {
  const { result } = renderHook(() => useBoardFilters());
  const task = mapCard(testCard, 6);
  function search(query: string) {
    act(() => result.current.setQuery(query));
    return selectBoardTasks([task], [], 'en', result.current, false);
  }
  expect(search('kb-101')).toEqual([task]);
  expect(search('KB-10001')).toEqual([]);
});
