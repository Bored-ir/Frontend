import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../../../shared/api/http';
import { getSession, getSessionSnapshot } from '../../../../shared/api/session';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { FolderIcon } from '../../../../shared/ui/primitives/icons';
import { formatTaskKey, type SprintTask } from '../../../tasks/public-api';
import { boardKeys, useBoardCards } from '../../hooks/useBoardQueries';
import type { BoardColumn } from '../../types/board-types';

type ArchivedCard = {
  id: string;
  title: string;
  listName: string;
  taskKey: string | undefined;
};

function restoreError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 403:
      return tr(
        language,
        'You cannot restore this card.',
        'نمی‌توانید این کارت را از بایگانی خارج کنید.',
      );
    case 404:
      return tr(language, 'Card not found.', 'کارت پیدا نشد.');
    default:
      return error instanceof Error && error.message.trim()
        ? error.message
        : tr(
            language,
            'Could not restore the card. Please try again.',
            'بازگرداندن کارت ممکن نبود. دوباره تلاش کنید.',
          );
  }
}

export function BoardArchiveModal({
  boardId,
  apiMode,
  columns,
  demoCards = [],
  canRestore = false,
  language,
  onRestore,
  onClose,
}: {
  boardId: number;
  apiMode: boolean;
  columns: BoardColumn[];
  demoCards?: SprintTask[];
  canRestore?: boolean;
  language: Language;
  onRestore?: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const toast = useToast();
  const cardsQuery = useBoardCards(boardId, apiMode);
  const restore = useMutation({
    mutationFn: async (id: string) => {
      if (!onRestore) throw new Error('Restore is not available.');
      await onRestore(id);
    },
  });

  const listName = (listId: number | string) => {
    const column = columns.find(
      (item) => item.backendId === Number(listId) || item.id === String(listId),
    );
    if (!column) return tr(language, 'Unknown list', 'فهرست نامشخص');
    return language === 'fa' ? column.persian : column.name;
  };

  const archived: ArchivedCard[] = apiMode
    ? (cardsQuery.data ?? [])
        .filter((card) => card.is_archived)
        .map((card) => ({
          id: String(card.id),
          title: card.title,
          listName: listName(card.board_list_id),
          taskKey: card.card_number === undefined ? undefined : formatTaskKey(card.card_number),
        }))
    : demoCards.map((card) => ({
        id: card.id,
        title: card.title,
        listName: listName(card.columnId),
        taskKey: formatTaskKey(card),
      }));

  async function handleRestore(id: string) {
    if (!canRestore || restore.isPending) return;
    const { revision } = getSession();
    try {
      await restore.mutateAsync(id);
      if (getSession().revision !== revision) return;
      if (apiMode) {
        const scope = getSessionSnapshot();
        await client.invalidateQueries({ queryKey: boardKeys.detail(scope, boardId) });
      }
      toast.push({
        title: tr(language, 'Card restored', 'کارت از بایگانی خارج شد'),
        tone: 'success',
      });
    } catch (caught) {
      if (getSession().revision !== revision) return;
      restore.reset();
      toast.push({ title: restoreError(caught, language), tone: 'error' });
    }
  }

  const loading = apiMode && cardsQuery.isLoading;
  const loadError = apiMode && cardsQuery.isError;

  return (
    <Modal
      open
      onClose={onClose}
      title={tr(language, 'Archive Items', 'موارد بایگانی‌شده')}
      description={tr(
        language,
        'Archived cards leave the board until they are restored.',
        'کارت‌های بایگانی‌شده تا زمان بازگرداندن روی برد نمایش داده نمی‌شوند.',
      )}
      footer={
        <Button variant="primary" onClick={onClose} disabled={restore.isPending}>
          {tr(language, 'Close', 'بستن')}
        </Button>
      }
    >
      <div className="space-y-3">
        {loadError && (
          <InlineAlert
            tone="error"
            title={tr(
              language,
              'Could not load archived cards.',
              'بارگذاری کارت‌های بایگانی‌شده ممکن نبود.',
            )}
            action={
              <Button variant="ghost" size="sm" onClick={() => void cardsQuery.refetch()}>
                {tr(language, 'Retry', 'تلاش دوباره')}
              </Button>
            }
          />
        )}
        {loading ? (
          <p className="rounded-xl border border-line bg-surface px-4 py-6 text-center text-sm text-text-muted">
            {tr(language, 'Loading archived cards…', 'در حال بارگذاری کارت‌های بایگانی‌شده…')}
          </p>
        ) : archived.length === 0 && !loadError ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center">
            <FolderIcon className="size-8 text-text-muted" />
            <p className="text-sm font-medium text-text">
              {tr(language, 'No archived cards', 'کارت بایگانی‌شده‌ای وجود ندارد')}
            </p>
            <p className="text-xs text-text-muted">
              {tr(
                language,
                'Cards archived from the board appear here.',
                'کارت‌هایی که از برد بایگانی شوند در اینجا نمایش داده می‌شوند.',
              )}
            </p>
          </div>
        ) : (
          <ul
            className="space-y-2"
            aria-label={tr(language, 'Archived cards', 'کارت‌های بایگانی‌شده')}
          >
            {archived.map((card) => (
              <li
                key={card.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">{card.title}</p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {card.taskKey && (
                      <>
                        <bdi>{card.taskKey}</bdi> ·{' '}
                      </>
                    )}
                    {card.listName}
                  </p>
                </div>
                {canRestore && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={restore.isPending}
                    onClick={() => {
                      void handleRestore(card.id);
                    }}
                  >
                    {restore.isPending && restore.variables === card.id
                      ? tr(language, 'Restoring…', 'در حال بازگرداندن…')
                      : tr(language, 'Restore', 'بازگرداندن')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
