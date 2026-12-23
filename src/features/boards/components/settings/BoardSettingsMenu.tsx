import { LoadingStatus } from '../../../../shared/ui/feedback/LoadingStatus';
import { lazy, Suspense, useState } from 'react';
import { tr, type Language } from '../../../../shared/config/locale';
import { DropdownMenu, type DropdownItem } from '../../../../shared/ui/overlays/DropdownMenu';
import { Button } from '../../../../shared/ui/primitives/Button';
import {
  EyeIcon,
  FileTextIcon,
  FolderIcon,
  PencilIcon,
  SendIcon,
  SettingsIcon,
  SunIcon,
  TrashIcon,
  UsersIcon,
} from '../../../../shared/ui/primitives/icons';
import type { BoardMemberDto } from '../../api/board-schemas';
import { boardCopy } from '../../lib/board-copy';
import type { BoardThemeValue } from '../../lib/board-theme';
import type { SprintTask } from '../../../tasks/public-api';
import type { BoardColumn, SprintBoardData } from '../../types/board-types';
import { InviteToBoardDialog } from '../InviteToBoardDialog';

const BoardAppearanceModal = lazy(() =>
  import('./BoardAppearanceModal').then((m) => ({ default: m.BoardAppearanceModal })),
);
const BoardArchiveModal = lazy(() =>
  import('./BoardArchiveModal').then((m) => ({ default: m.BoardArchiveModal })),
);
const BoardCollaboratorsModal = lazy(() =>
  import('./BoardCollaboratorsModal').then((m) => ({ default: m.BoardCollaboratorsModal })),
);
const BoardExportModal = lazy(() =>
  import('./BoardExportModal').then((m) => ({ default: m.BoardExportModal })),
);
const BoardVisibilityModal = lazy(() =>
  import('./BoardVisibilityModal').then((m) => ({ default: m.BoardVisibilityModal })),
);
const DeleteBoardModal = lazy(() =>
  import('./DeleteBoardModal').then((m) => ({ default: m.DeleteBoardModal })),
);
const EditBoardModal = lazy(() =>
  import('./EditBoardModal').then((m) => ({ default: m.EditBoardModal })),
);

type ActiveDialog =
  | 'edit'
  | 'appearance'
  | 'collaborators'
  | 'invite'
  | 'visibility'
  | 'export'
  | 'archive'
  | 'delete'
  | null;

export function BoardSettingsMenu({
  boardId,
  boardName,
  workspaceId,
  ownerId,
  isOwner,
  canEditBoard,
  apiMode,
  isArchived,
  canInvite,
  currentSprint,
  data,
  columns,
  roster,
  boardTheme,
  onBoardThemeChange,
  onUploadBackground,
  onRemoveBackground,
  canManageBackground = true,
  isPublic = false,
  canRestoreCards = false,
  archivedCards,
  onRestoreCard,
  language,
}: {
  boardId: number;
  boardName: string;
  workspaceId: number | undefined;
  ownerId: number | undefined;
  isOwner: boolean;
  canEditBoard: boolean;
  apiMode: boolean;
  isArchived: boolean;
  canInvite: boolean;
  currentSprint: number | undefined;
  data: SprintBoardData;
  columns: BoardColumn[];
  roster: {
    data: BoardMemberDto[] | undefined;
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
  };
  boardTheme: BoardThemeValue;
  onBoardThemeChange: (value: BoardThemeValue) => boolean | void | Promise<boolean | void>;
  onUploadBackground?: (file: File) => Promise<void>;
  onRemoveBackground?: () => Promise<void>;
  canManageBackground?: boolean;
  isPublic?: boolean;
  canRestoreCards?: boolean;
  archivedCards?: SprintTask[];
  onRestoreCard?: (id: string) => Promise<void>;
  language: Language;
}) {
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const copy = boardCopy[language];

  const items: DropdownItem[] = [
    ...(apiMode && canEditBoard
      ? [
          {
            id: 'edit-board',
            label: tr(language, 'Edit board', 'ویرایش برد'),
            icon: <PencilIcon className="size-4" />,
            onSelect: () => setDialog('edit'),
          },
        ]
      : []),
    {
      id: 'appearance',
      label: tr(language, 'Appearance', 'ظاهر برد'),
      icon: <SunIcon className="size-4" />,
      onSelect: () => setDialog('appearance'),
    },
    {
      id: 'collaborators',
      label: tr(language, 'Collaborators', 'همکاران'),
      icon: <UsersIcon className="size-4" />,
      onSelect: () => setDialog('collaborators'),
    },
    ...(canInvite
      ? [
          {
            id: 'invite',
            label: tr(language, 'Invite', 'دعوت'),
            icon: <SendIcon className="size-4" />,
            onSelect: () => setDialog('invite'),
          },
        ]
      : []),
    ...(apiMode
      ? [
          {
            id: 'visibility',
            label: isPublic
              ? tr(language, 'Visibility: Public', 'نمایش: عمومی')
              : tr(language, 'Visibility: Private', 'نمایش: خصوصی'),
            icon: <EyeIcon className="size-4" />,
            onSelect: () => setDialog('visibility'),
          },
        ]
      : []),
    {
      id: 'export',
      label: tr(language, 'Export (JSON)', 'خروجی (JSON)'),
      icon: <FileTextIcon className="size-4" />,
      onSelect: () => setDialog('export'),
    },
    {
      id: 'archive',
      label: tr(language, 'Archive Items', 'موارد بایگانی‌شده'),
      icon: <FolderIcon className="size-4" />,
      onSelect: () => setDialog('archive'),
    },
    ...(apiMode && isOwner
      ? [
          {
            id: 'delete-board',
            label: tr(language, 'Delete board', 'حذف برد'),
            icon: <TrashIcon className="size-4" />,
            danger: true,
            onSelect: () => setDialog('delete'),
          },
        ]
      : []),
  ];

  return (
    <>
      <DropdownMenu
        label={copy.settings}
        trigger={
          <Button
            variant="outline"
            size="icon"
            className="sprint-settings-trigger"
            aria-label={copy.settings}
            title={copy.settings}
          >
            <SettingsIcon className="size-4" />
          </Button>
        }
        items={items}
      />

      <Suspense fallback={<LoadingStatus language={language} />}>
        {dialog === 'edit' && apiMode && canEditBoard && (
          <EditBoardModal
            boardId={boardId}
            data={data}
            isOwner={isOwner}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'appearance' && (
          <BoardAppearanceModal
            language={language}
            selected={boardTheme}
            onSelect={onBoardThemeChange}
            {...(canManageBackground && !isArchived && onUploadBackground
              ? { onUpload: onUploadBackground }
              : {})}
            {...(canManageBackground && !isArchived && onRemoveBackground
              ? { onRemoveCustom: onRemoveBackground }
              : {})}
            canManageBackground={canManageBackground && !isArchived}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'collaborators' && (
          <BoardCollaboratorsModal
            boardId={boardId}
            ownerId={ownerId}
            isOwner={isOwner}
            apiMode={apiMode}
            isArchived={isArchived}
            roster={roster}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'invite' && canInvite && (
          <InviteToBoardDialog
            boardId={boardId}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'visibility' && apiMode && (
          <BoardVisibilityModal
            boardId={boardId}
            isPublic={isPublic}
            canEdit={isOwner && !isArchived}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'export' && (
          <BoardExportModal
            apiMode={apiMode}
            data={data}
            columns={columns}
            currentSprint={currentSprint}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'archive' && (
          <BoardArchiveModal
            boardId={boardId}
            apiMode={apiMode}
            columns={columns}
            {...(archivedCards ? { demoCards: archivedCards } : {})}
            canRestore={canRestoreCards && !isArchived}
            language={language}
            {...(onRestoreCard ? { onRestore: onRestoreCard } : {})}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === 'delete' && apiMode && isOwner && (
          <DeleteBoardModal
            boardId={boardId}
            boardName={boardName}
            workspaceId={workspaceId}
            language={language}
            onClose={() => setDialog(null)}
          />
        )}
      </Suspense>
    </>
  );
}
