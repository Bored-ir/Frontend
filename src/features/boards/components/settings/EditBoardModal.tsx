import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { getSession } from '../../../../shared/api/session';
import { tr, type Language } from '../../../../shared/config/locale';
import { normalizeDigits } from '../../../../shared/lib/normalize-digits';
import { monitoringMeta } from '../../../../shared/monitoring/report';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { boardApi } from '../../api/board-api';
import type { UpdateBoardDto } from '../../api/board-schemas';
import { boardKeys } from '../../hooks/useBoardQueries';
import type { SprintBoardData } from '../../types/board-types';

function updateError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 400:
      return tr(
        language,
        'Please check the board fields and try again.',
        'مقادیر واردشده را بررسی کنید.',
      );
    case 403:
      return tr(
        language,
        'You do not have permission to make this change.',
        'اجازه اعمال این تغییر را ندارید.',
      );
    case 404:
      return tr(language, 'Board not found.', 'برد پیدا نشد.');
    default:
      return tr(
        language,
        'Could not update board settings. Please try again.',
        'ذخیره تغییرات برد ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

export function EditBoardModal({
  boardId,
  data,
  isOwner,
  language,
  onClose,
}: {
  boardId: number;
  data: SprintBoardData;
  isOwner: boolean;
  language: Language;
  onClose: () => void;
}) {
  const formId = useId();
  const client = useQueryClient();
  const toast = useToast();
  const submitting = useRef(false);

  const initialName = data.name ?? data.workspace;
  const initialDescription = data.description ?? '';
  const initialCategory = data.category ?? '';
  const initialDuration = data.sprintDurationDays ?? 14;
  const initialArchived = Boolean(data.isArchived);

  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [category, setCategory] = useState(initialCategory);
  const [duration, setDuration] = useState(String(initialDuration));
  const [isArchived, setIsArchived] = useState(initialArchived);
  const [error, setError] = useState<string>();

  const mutation = useMutation({
    meta: monitoringMeta('board.update'),
    mutationFn: (payload: UpdateBoardDto) => boardApi.updateBoard(boardId, payload),
  });

  function close() {
    if (!submitting.current) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const trimmedName = name.trim();
    const nameChanged = trimmedName !== initialName.trim();
    const descriptionChanged = description !== initialDescription;

    if (!isOwner && (nameChanged || descriptionChanged)) {
      setError(
        tr(
          language,
          'Only the board owner can change the board name or description.',
          'فقط مالک برد می‌تواند نام یا توضیحات برد را تغییر دهد.',
        ),
      );
      return;
    }

    if (!trimmedName) {
      setError(tr(language, 'Enter a board name.', 'نام برد را وارد کنید.'));
      return;
    }

    const normalizedDuration = normalizeDigits(duration).trim();
    const parsedDuration = /^\d+$/.test(normalizedDuration) ? Number(normalizedDuration) : NaN;
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 365) {
      setError(
        tr(
          language,
          'Sprint duration must be a whole number between 1 and 365 days.',
          'مدت اسپرینت باید عددی صحیح بین ۱ تا ۳۶۵ روز باشد.',
        ),
      );
      return;
    }

    const payload: UpdateBoardDto = {};
    if (isOwner && nameChanged) payload.name = trimmedName;
    if (isOwner && descriptionChanged) payload.description = description;
    if (category.trim() !== initialCategory.trim()) payload.category = category.trim();
    if (parsedDuration !== initialDuration) payload.sprint_duration_days = parsedDuration;
    if (isArchived !== initialArchived) payload.is_archived = isArchived;

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }

    const { revision } = getSession();
    submitting.current = true;
    setError(undefined);
    try {
      await mutation.mutateAsync(payload);
      if (getSession().revision !== revision) return;
      toast.push({
        title: tr(language, 'Board updated', 'برد به‌روزرسانی شد'),
        tone: 'success',
      });
      await client.invalidateQueries({
        queryKey: boardKeys.detail(String(getSession().revision), boardId),
      });
      onClose();
    } catch (caught) {
      if (getSession().revision !== revision) return;
      setError(updateError(caught, language));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title={tr(language, 'Edit board', 'ویرایش برد')}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={mutation.isPending}>
            {tr(language, 'Cancel', 'انصراف')}
          </Button>
          <Button type="submit" form={formId} variant="primary" disabled={mutation.isPending}>
            {mutation.isPending
              ? tr(language, 'Saving…', 'در حال ذخیره…')
              : tr(language, 'Save changes', 'ذخیره تغییرات')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        {error && <InlineAlert tone="error" title={error} />}

        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          <span>{tr(language, 'Board name', 'نام برد')}</span>
          <input
            type="text"
            value={name}
            maxLength={255}
            disabled={mutation.isPending}
            onChange={(event) => {
              setName(event.target.value);
              if (!isOwner) {
                setError(
                  tr(
                    language,
                    'Only the board owner can change the board name or description.',
                    'فقط مالک برد می‌تواند نام یا توضیحات برد را تغییر دهد.',
                  ),
                );
              } else {
                setError(undefined);
              }
            }}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          <span>{tr(language, 'Description', 'توضیحات')}</span>
          <textarea
            rows={3}
            value={description}
            disabled={mutation.isPending}
            onChange={(event) => {
              setDescription(event.target.value);
              if (!isOwner) {
                setError(
                  tr(
                    language,
                    'Only the board owner can change the board name or description.',
                    'فقط مالک برد می‌تواند نام یا توضیحات برد را تغییر دهد.',
                  ),
                );
              } else {
                setError(undefined);
              }
            }}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
            <span>{tr(language, 'Category', 'دسته‌بندی')}</span>
            <input
              type="text"
              value={category}
              maxLength={100}
              disabled={mutation.isPending}
              onChange={(event) => {
                setCategory(event.target.value);
                setError(undefined);
              }}
              className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
            <span>{tr(language, 'Sprint duration (days)', 'مدت اسپرینت (روز)')}</span>
            <input
              type="text"
              inputMode="numeric"
              value={duration}
              disabled={mutation.isPending}
              onChange={(event) => {
                setDuration(event.target.value);
                setError(undefined);
              }}
              className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-primary"
            />
          </label>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface p-3">
          <input
            type="checkbox"
            checked={isArchived}
            disabled={mutation.isPending}
            onChange={(event) => {
              setIsArchived(event.target.checked);
              setError(undefined);
            }}
          />
          <span className="text-sm font-medium text-text">
            {tr(language, 'Archive this board', 'بایگانی کردن این برد')}
          </span>
        </label>
      </form>
    </Modal>
  );
}
