import { useState } from 'react';
import { tr, type Language } from '../../../../shared/config/locale';
import { DropdownMenu, type DropdownItem } from '../../../../shared/ui/overlays/DropdownMenu';
import { Button } from '../../../../shared/ui/primitives/Button';
import {
  ChevronDownIcon,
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
import type { BoardColumn, SprintBoardData } from '../../types/board-types';
import { InviteToBoardDialog } from '../InviteToBoardDialog';
import { BoardAppearanceModal } from './BoardAppearanceModal';
import { BoardArchiveModal } from './BoardArchiveModal';
import { BoardCollaboratorsModal } from './BoardCollaboratorsModal';
import { BoardExportModal } from './BoardExportModal';
import { DeleteBoardModal } from './DeleteBoardModal';
import { EditBoardModal } from './EditBoardModal';

type ActiveDialog =
  'edit' | 'appearance' | 'collaborators' | 'invite' | 'export' | 'archive' | 'delete' | null;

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
  onBoardThemeChange: (value: BoardThemeValue) => boolean | void;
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
          <Button variant="outline" size="sm" aria-label={copy.settings} title={copy.settings}>
            <SettingsIcon className="size-4" />
            <ChevronDownIcon />
          </Button>
        }
        items={items}
      />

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
        <BoardArchiveModal language={language} onClose={() => setDialog(null)} />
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
    </>
  );
}
