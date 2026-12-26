import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ApiTaskDetailsPanel } from './ApiTaskDetailsPanel';
import { mapCard } from '../../boards/api/board-adapters';
import { testCard, testTime } from '../../boards/api/board-test-fixtures';

const queries = vi.hoisted(() => ({
  detail: { data: undefined as unknown, isPending: true, error: null, refetch: vi.fn() },
  checklists: { data: undefined as unknown, isPending: false, error: null, refetch: vi.fn() },
  comments: { data: undefined as unknown, isPending: true, error: null, refetch: vi.fn() },
  attachments: { data: [] as unknown, isPending: false, error: null, refetch: vi.fn() },
}));
vi.mock('../hooks/useTaskApi', () => ({
  useTaskDetails: () => queries,
  useTaskLabels: () => ({ data: [], isPending: false, error: null, refetch: vi.fn() }),
  taskKeys: {
    labels: () => ['labels'],
    attachments: () => ['attachments'],
  },
}));
vi.mock('@tanstack/react-query', async () => {
  const actual =
    await vi.importActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  };
});
vi.mock('../../../shared/api/session', async () => {
  const actual = await vi.importActual<typeof import('../../../shared/api/session')>(
    '../../../shared/api/session',
  );
  return {
    ...actual,
    useApiSession: () => ({ scope: 'test', authenticationRequired: false }),
  };
});

test('card details shell loads detail and comments for an open sprint card', () => {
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
  expect(screen.getByRole('status')).toHaveTextContent(/loading task details/i);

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

  expect(screen.getByRole('heading', { name: 'Card details' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Steps' })).toBeInTheDocument();
  expect(screen.getByText('Step')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Comments and activity' })).toBeInTheDocument();
  const titleRow = document.querySelector('.card-details-title-block');
  expect(titleRow).toBeInTheDocument();
  expect(titleRow?.querySelector('.card-details-status')).toBeInTheDocument();
  expect(titleRow?.querySelector('.card-details-keyline')).toBeInTheDocument();
  expect(titleRow?.querySelector('input[type="checkbox"]')).toBeInTheDocument();
});
