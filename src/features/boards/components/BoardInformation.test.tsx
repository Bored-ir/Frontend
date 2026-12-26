import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { testBoard, testStatus } from '../api/board-test-fixtures';
import { BoardInformation } from './BoardInformation';

test('shows only matching sprint timing, preserves board colors and handles unavailable data', () => {
  const retry = vi.fn();
  const props = {
    board: {
      ...testBoard,
      description: ' ',
      category: '',
      backgroundColor: '#d6b644',
      is_archived: true,
    },
    number: 2,
    current: 3,
    status: testStatus,
    retry,
    error: null,
  };
  const { rerender } = render(<BoardInformation locale="en" {...props} />);
  expect(screen.getByText('No description')).toBeVisible();
  expect(screen.getByText('Archived')).toBeVisible();
  expect(screen.getByText('Historical sprint')).toBeVisible();
  expect(screen.getByText('#d6b644').firstElementChild).toHaveStyle({ backgroundColor: '#d6b644' });
  expect(screen.queryByText(/elapsed$/)).toBeNull();
  expect(screen.getByRole('status')).toBeVisible();
  rerender(
    <BoardInformation locale="en" {...props} status={{ ...testStatus, sprint_number: 2 }} />,
  );
  expect(screen.getAllByRole('progressbar')).toHaveLength(3);
  rerender(
    <BoardInformation
      locale="en"
      {...props}
      board={testBoard}
      status={{ ...testStatus, sprint_number: 2 }}
    />,
  );
  expect(screen.queryByText('Background color')).toBeNull();
  expect(screen.getByText('1 day elapsed')).toBeVisible();
  rerender(
    <BoardInformation locale="en" {...props} status={undefined} error={new Error('Unavailable')} />,
  );
  fireEvent.click(screen.getByRole('button'));
  expect(retry).toHaveBeenCalledOnce();
});
