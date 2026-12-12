import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { getSession } from '../../../../shared/api/session';
import { tr, type Language } from '../../../../shared/config/locale';
import { navigate } from '../../../../shared/hooks/usePathname';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { boardApi } from '../../api/board-api';

function deleteError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 403:
      return tr(
        language,
        'Only the board owner can delete this board.',
        'فقط مالک برد می‌تواند این برد را حذف کند.',
      );
    case 404:
      return tr(language, 'This board could not be found.', 'این برد پیدا نشد.');
    default:
      return tr(
        language,
        'Could not delete the board. Please try again.',
        'حذف برد ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

export function DeleteBoardModal({
  boardId,
  boardName,
  workspaceId,
  language,
  onClose,
}: {
  boardId: number;
  boardName: string;
  workspaceId: number | undefined;
  language: Language;
  onClose: () => void;
}) {
  const formId = useId();
  const client = useQueryClient();
  const toast = useToast();
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string>();
  const submitting = useRef(false);

  const mutation = useMutation({
    mutationFn: () => boardApi.deleteBoard(boardId),
  });

  const confirmed = confirmation.trim() === boardName.trim();

  function close() {
    if (!submitting.current) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !confirmed) return;
    const { revision } = getSession();
    submitting.current = true;
    setError(undefined);
    try {
      await mutation.mutateAsync();
      if (getSession().revision !== revision) return;
      toast.push({
        title: tr(language, 'Board deleted', 'برد حذف شد'),
        tone: 'success',
      });
      await client.invalidateQueries();
      onClose();
      navigate(workspaceId ? `/workspaces/${workspaceId}` : '/boards', { replace: true });
    } catch (caught) {
      if (getSession().revision !== revision) return;
      setError(deleteError(caught, language));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title={tr(language, 'Delete board', 'حذف برد')}
      description={tr(
        language,
        'This permanently deletes the board, its lists, cards, and sprint history. This action cannot be undone.',
        'این کار برد، لیست‌ها، کارت‌ها و تاریخچه اسپرینت را برای همیشه حذف می‌کند و قابل بازگشت نیست.',
      )}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={mutation.isPending}>
            {tr(language, 'Cancel', 'انصراف')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            disabled={!confirmed || mutation.isPending}
          >
            {mutation.isPending
              ? tr(language, 'Deleting…', 'در حال حذف…')
              : tr(language, 'Delete board', 'حذف برد')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
        {error && <InlineAlert tone="error" title={error} />}
        <label className="block space-y-1.5 text-xs text-text-muted">
          <span>
            {tr(
              language,
              `Type "${boardName}" to confirm deletion:`,
              `برای تأیید حذف، عبارت «${boardName}» را وارد کنید:`,
            )}
          </span>
          <input
            type="text"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder={boardName}
            disabled={mutation.isPending}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-danger"
          />
        </label>
      </form>
    </Modal>
  );
}
