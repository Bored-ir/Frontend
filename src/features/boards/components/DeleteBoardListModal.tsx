import { useRef, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { ApiBoardState } from './ApiBoardState';
import type { BoardColumn, BoardLocale } from '../types/board-types';

export function DeleteBoardListModal({
  column,
  locale,
  onDelete,
  onClose,
}: {
  column: BoardColumn;
  locale: BoardLocale;
  onDelete: (id: string) => void | Promise<void>;
  onClose: () => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const fa = locale === 'fa';
  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      await onDelete(column.id);
      onClose();
    } catch (error) {
      setError(error);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <Modal
      open
      title={fa ? 'حذف فهرست' : 'Delete list'}
      onClose={() => {
        if (!submitting.current) onClose();
      }}
      description={
        fa
          ? 'همهٔ کارت‌های این فهرست نیز حذف می‌شوند. این کار قابل بازگشت نیست.'
          : 'All cards in this list will also be deleted. This cannot be undone.'
      }
      footer={
        <>
          <Button disabled={pending} onClick={onClose}>
            {fa ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            disabled={pending}
            onClick={() => {
              void remove();
            }}
          >
            {fa ? 'حذف فهرست و کارت‌ها' : 'Delete list and cards'}
          </Button>
        </>
      }
    >
      <p>{column.name}</p>
      {Boolean(error) && <ApiBoardState locale={locale} error={error} />}
    </Modal>
  );
}
