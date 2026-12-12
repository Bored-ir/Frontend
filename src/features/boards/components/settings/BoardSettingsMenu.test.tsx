import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { BoardMemberDto } from '../../api/board-schemas';
import type { BoardColumn, SprintBoardData } from '../../types/board-types';
import { BoardSettingsMenu } from './BoardSettingsMenu';

const columns: BoardColumn[] = [
  {
    id: '1',
    backendId: 1,
    listType: 'todo',
    name: 'To Do',
    persian: 'برای انجام',
    order: 0,
    tone: 'neutral',
    completion: 'unfinished',
  },
];

const boardData: SprintBoardData = {
  workspaceId: 7,
  boardId: 42,
  workspace: 'Engineering',
  name: 'Core Board',
  columns,
  tasks: [],
  people: [],
};

const rosterMembers: BoardMemberDto[] = [
  {
    member_id: 1,
    display_name: 'Alice Owner',
    avatar: null,
    bio: '',
    skills: '',
    role: 'owner',
    role_display: 'Owner',
    joined_at: '2026-01-01T00:00:00Z',
  },
  {
    member_id: 2,
    display_name: 'Bob Member',
    avatar: null,
    bio: '',
    skills: '',
    role: 'observer',
    role_display: 'Observer',
    joined_at: '2026-01-02T00:00:00Z',
  },
];

function renderMenu(isOwner: boolean, canEditBoard = isOwner) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <BoardSettingsMenu
          boardId={42}
          boardName="Core Board"
          workspaceId={7}
          ownerId={1}
          isOwner={isOwner}
          canEditBoard={canEditBoard}
          apiMode
          isArchived={false}
          canInvite={isOwner}
          currentSprint={1}
          data={boardData}
          columns={columns}
          roster={{
            data: rosterMembers,
            isPending: false,
            isError: false,
            refetch: vi.fn(),
          }}
          boardTheme={{ preset: 'default' }}
          onBoardThemeChange={vi.fn()}
          language="en"
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('BoardSettingsMenu', () => {
  test('owner sees all settings items including Delete board and can edit collaborator roles', () => {
    renderMenu(true);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.getByRole('menuitem', { name: 'Edit board' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Appearance' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Collaborators' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Invite' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Export (JSON)' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Archive Items' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Delete board' })).toBeVisible();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Collaborators' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Collaborators' }));
    expect(dialog.getByText('Alice Owner', { selector: 'p' })).toBeVisible();
    expect(dialog.getByText('Owner')).toBeVisible();
    expect(dialog.getByLabelText('Role for Bob Member')).toBeVisible();
  });

  test('non-owner does not see Delete board and cannot edit collaborator roles', () => {
    renderMenu(false);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.queryByRole('menuitem', { name: 'Delete board' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Collaborators' }));

    const dialog = within(screen.getByRole('dialog', { name: 'Collaborators' }));
    expect(dialog.getByText('Bob Member', { selector: 'p' })).toBeVisible();
    expect(dialog.queryByLabelText('Role for Bob Member')).not.toBeInTheDocument();
  });
});
