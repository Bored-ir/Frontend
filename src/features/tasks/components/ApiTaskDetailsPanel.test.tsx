import { render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ApiTaskDetailsPanel } from './ApiTaskDetailsPanel';
import { mapCard } from '../../boards/api/board-adapters';
import { testCard, testTime } from '../../boards/api/board-test-fixtures';

const queries = vi.hoisted(() => ({
  detail: { data: undefined as unknown, isPending: true, error: null, refetch: vi.fn() },
  comments: { data: undefined as unknown, isPending: true, error: null, refetch: vi.fn() },
}));
vi.mock('../hooks/useTaskApi', () => ({ useTaskDetails: () => queries }));

test('async detail/comment arrivals and pending transitions retain one checklist and one activity region', () => {
  const props = {
    task: mapCard(testCard, 6),
    boardId: 42,
    open: true,
    columns: [{ id: '6', name: 'In progress' }],
    people: [],
    locale: 'en' as const,
    readOnly: true,
    capabilities: {
      checklistToggle: true,
      checklistManagement: false,
      comments: true,
      commentModeration: false,
    },
    onClose: vi.fn(),
    onUpdate: vi.fn(),
    onComment: vi.fn(),
    onDuplicate: vi.fn(),
    onChecklist: vi.fn(),
    onEditComment: vi.fn(),
    onDeleteComment: vi.fn(),
  };
  const view = render(<ApiTaskDetailsPanel {...props} />);
  queries.detail.data = {
    ...testCard,
    board_id: 42,
    board_list_id: 6,
    checklist: {
      id: 15,
      title: 'Steps',
      created_at: testTime,
      items: [
        {
          id: 21,
          content: 'Step',
          position: 0,
          is_completed: false,
          completed_by_user: null,
          completed_at: null,
          created_at: testTime,
        },
      ],
    },
  };
  queries.detail.isPending = false;
  view.rerender(<ApiTaskDetailsPanel {...props} />);
  queries.comments.data = [];
  queries.comments.isPending = false;
  view.rerender(<ApiTaskDetailsPanel {...props} />);
  for (const mutationPending of [true, false, true, false]) {
    view.rerender(<ApiTaskDetailsPanel {...props} mutationPending={mutationPending} />);
    expect(screen.getAllByRole('region', { name: 'Checklist' })).toHaveLength(1);
    expect(screen.getAllByRole('region', { name: 'Activity' })).toHaveLength(1);
  }
  expect(
    within(screen.getByRole('region', { name: 'Checklist' })).getByRole('checkbox', {
      name: 'Step',
    }),
  ).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Edit item: Step' })).toBeDisabled();
});
