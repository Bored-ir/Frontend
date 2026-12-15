import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import { clearSession, establishSession } from '../../../../shared/api/session';
import * as http from '../../../../shared/api/http';
import type { BoardColumn } from '../../types/board-types';
import { BoardArchiveModal } from './BoardArchiveModal';

const columns: BoardColumn[] = [
  {
    id: '7',
    backendId: 7,
    listType: 'todo',
    name: 'To Do',
    persian: 'برای انجام',
    order: 0,
    tone: 'neutral',
    completion: 'unfinished',
  },
];

afterEach(() => {
  clearSession();
  vi.restoreAllMocks();
});

function renderModal({
  apiMode = true,
  canRestore = true,
  onRestore = vi.fn(async () => {}),
}: {
  apiMode?: boolean;
  canRestore?: boolean;
  onRestore?: (id: string) => Promise<void>;
} = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <BoardArchiveModal
          boardId={42}
          apiMode={apiMode}
          columns={columns}
          canRestore={canRestore}
          language="en"
          onRestore={onRestore}
          onClose={() => {}}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('BoardArchiveModal', () => {
  test('lists archived cards from the board cards API and restores them', async () => {
    establishSession('synthetic-access');
    vi.spyOn(http, 'apiRequest').mockResolvedValue([
      {
        id: 18,
        board_id: 42,
        card_number: 4,
        board_list_id: 7,
        title: 'Implement retries',
        is_archived: true,
      },
      {
        id: 19,
        board_id: 42,
        card_number: 5,
        board_list_id: 7,
        title: 'Active card',
        is_archived: false,
      },
    ]);
    const onRestore = vi.fn(async () => {});
    renderModal({ onRestore });

    const dialog = within(screen.getByRole('dialog', { name: 'Archive Items' }));
    expect(dialog.queryByRole('tab', { name: 'Archived lists' })).not.toBeInTheDocument();
    await waitFor(() => expect(dialog.getByText('Implement retries')).toBeVisible());
    expect(dialog.queryByText('Active card')).not.toBeInTheDocument();
    expect(dialog.getByText(/KB-4/)).toBeVisible();
    expect(dialog.getByText(/To Do/)).toBeVisible();

    fireEvent.click(dialog.getByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(onRestore).toHaveBeenCalledWith('18'));
  });

  test('hides restore when the viewer cannot manage cards', async () => {
    establishSession('synthetic-access');
    vi.spyOn(http, 'apiRequest').mockResolvedValue([
      {
        id: 18,
        board_id: 42,
        board_list_id: 7,
        title: 'Implement retries',
        is_archived: true,
      },
    ]);
    renderModal({ canRestore: false });
    await waitFor(() => expect(screen.getByText('Implement retries')).toBeVisible());
    expect(screen.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
  });
});
