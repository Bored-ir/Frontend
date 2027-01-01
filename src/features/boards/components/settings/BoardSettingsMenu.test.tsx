import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { BoardMemberDto } from '../../api/board-schemas';
import type { BoardColumn, SprintBoardData } from '../../types/board-types';
import { BoardSettingsMenu } from './BoardSettingsMenu';

beforeAll(async () => {
  // Transform the lazy modals in setup so opening them does not wait on a cold import.
  await Promise.all([
    import('./BoardAppearanceModal'),
    import('./BoardArchiveModal'),
    import('./BoardCollaboratorsModal'),
    import('./BoardExportModal'),
    import('./BoardVisibilityModal'),
    import('./DeleteBoardModal'),
    import('./EditBoardModal'),
  ]);
});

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
    avatar_color: '#7DD3FC',
    avatar_text_color: '#000000',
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
    avatar_color: '#FCA5A5',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'observer',
    role_display: 'Observer',
    joined_at: '2026-01-02T00:00:00Z',
  },
];

function renderMenu({
  isOwner,
  canEditBoard = isOwner,
  canManageBackground = isOwner,
  onUploadBackground,
  onRemoveBackground,
}: {
  isOwner: boolean;
  canEditBoard?: boolean;
  canManageBackground?: boolean;
  onUploadBackground?: (file: File) => Promise<void>;
  onRemoveBackground?: () => Promise<void>;
}) {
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
          {...(onUploadBackground ? { onUploadBackground } : {})}
          {...(onRemoveBackground ? { onRemoveBackground } : {})}
          canManageBackground={canManageBackground}
          language="en"
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('BoardSettingsMenu', () => {
  test('owner sees all settings items including Delete board and can edit collaborator roles', async () => {
    renderMenu({ isOwner: true });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.getByRole('menuitem', { name: 'Edit board' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Appearance' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Collaborators' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Invite' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Visibility: Private' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Export (JSON)' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Archive Items' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Delete board' })).toBeVisible();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Collaborators' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Collaborators' }));
    expect(dialog.getByText('Alice Owner', { selector: 'p' })).toBeVisible();
    expect(dialog.getByText('Owner')).toBeVisible();
    expect(dialog.getByLabelText('Role for Bob Member')).toBeVisible();
  });

  test('non-owner does not see Delete board and cannot edit collaborator roles', async () => {
    renderMenu({ isOwner: false, canManageBackground: false });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.queryByRole('menuitem', { name: 'Delete board' })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Visibility: Private' })).toBeVisible();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Collaborators' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Collaborators' }));
    expect(dialog.getByText('Bob Member', { selector: 'p' })).toBeVisible();
    expect(dialog.queryByLabelText('Role for Bob Member')).not.toBeInTheDocument();
  });

  test('archive items lists cards only and has no lists tab', async () => {
    renderMenu({ isOwner: true });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive Items' }));

    const archive = within(await screen.findByRole('dialog', { name: 'Archive Items' }));
    expect(archive.queryByRole('tab', { name: 'Archived lists' })).not.toBeInTheDocument();
    expect(archive.getByText('No archived cards')).toBeVisible();
  });

  test('ordinary members can view appearance but cannot upload or change backgrounds', async () => {
    renderMenu({
      isOwner: false,
      canEditBoard: false,
      canManageBackground: false,
      onUploadBackground: vi.fn(async () => {}),
      onRemoveBackground: vi.fn(async () => {}),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Appearance' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Board appearance' }));
    expect(
      dialog.getByText('Only the board owner or an admin can change the background.'),
    ).toBeVisible();
    expect(dialog.queryByRole('button', { name: 'Upload picture' })).not.toBeInTheDocument();
    expect(dialog.getByRole('radio', { name: 'Default' })).toBeDisabled();
  });

  test('owner can open visibility and choose public or private', async () => {
    renderMenu({ isOwner: true });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Visibility: Private' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Board visibility' }));
    expect(dialog.getByRole('radio', { name: /Private/ })).toBeChecked();
    expect(dialog.getByRole('radio', { name: /Public/ })).toBeEnabled();
  });

  test('members can view visibility as read-only', async () => {
    renderMenu({ isOwner: false, canEditBoard: false, canManageBackground: false });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Visibility: Private' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Board visibility' }));
    expect(dialog.getByText('Only the board owner can change visibility.')).toBeVisible();
    expect(dialog.getByRole('radio', { name: /Private/ })).toBeChecked();
    expect(dialog.getByRole('radio', { name: /Public/ })).toBeDisabled();
  });

  test('admins can upload a custom board background', async () => {
    renderMenu({
      isOwner: false,
      canEditBoard: true,
      canManageBackground: true,
      onUploadBackground: vi.fn(async () => {}),
      onRemoveBackground: vi.fn(async () => {}),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Appearance' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Board appearance' }));
    expect(dialog.getByRole('button', { name: 'Upload picture' })).toBeVisible();
    expect(dialog.getByRole('radio', { name: 'Default' })).toBeEnabled();
  });
});
