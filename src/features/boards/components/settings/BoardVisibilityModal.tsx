import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { getSession, getSessionSnapshot } from '../../../../shared/api/session';
import type { BoardDto } from '../../api/board-schemas';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { CheckIcon, EyeIcon, LockIcon } from '../../../../shared/ui/primitives/icons';
import { boardApi } from '../../api/board-api';
import { boardKeys } from '../../hooks/useBoardQueries';

type VisibilityOption = 'private' | 'public';

function visibilityError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 403:
      return tr(
        language,
        'Only the board owner can change visibility.',
        'فقط مالک برد می‌تواند نمایش برد را تغییر دهد.',
      );
    case 404:
      return tr(language, 'Board not found.', 'برد پیدا نشد.');
    default:
      return tr(
        language,
        'Could not update board visibility. Please try again.',
        'تغییر نمایش برد ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

export function BoardVisibilityModal({
  boardId,
  isPublic,
  canEdit = true,
  language,
  onClose,
}: {
  boardId: number;
  isPublic: boolean;
  canEdit?: boolean;
  language: Language;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [selected, setSelected] = useState<VisibilityOption>(isPublic ? 'public' : 'private');

  const mutation = useMutation({
    mutationFn: (nextPublic: boolean) => boardApi.updateVisibility(boardId, nextPublic),
  });

  async function handleSelect(option: VisibilityOption) {
    if (!canEdit) return;
    const nextPublic = option === 'public';
    if (option === selected || mutation.isPending) return;
    const previous = selected;
    setSelected(option);
    setError(undefined);
    const { revision } = getSession();
    try {
      const updated = await mutation.mutateAsync(nextPublic);
      if (getSession().revision !== revision) return;
      const scope = getSessionSnapshot();
      const metadataKey = [...boardKeys.detail(scope, boardId), 'metadata'] as const;
      const nextValue = updated.is_public;
      client.setQueryData<BoardDto>(metadataKey, (current) =>
        current ? { ...current, is_public: nextValue } : current,
      );
      toast.push({
        title: nextValue
          ? tr(language, 'Board is now public', 'برد اکنون عمومی است')
          : tr(language, 'Board is now private', 'برد اکنون خصوصی است'),
        tone: 'success',
      });
      await client.invalidateQueries({ queryKey: boardKeys.detail(scope, boardId) });
      client.setQueryData<BoardDto>(metadataKey, (current) =>
        current ? { ...current, is_public: current.is_public ?? nextValue } : current,
      );
    } catch (caught) {
      if (getSession().revision !== revision) return;
      setSelected(previous);
      setError(
        caught instanceof ApiError || caught instanceof Error
          ? caught.message
          : visibilityError(caught, language),
      );
    }
  }

  const options: Array<{
    id: VisibilityOption;
    label: string;
    description: string;
    icon: typeof LockIcon;
  }> = [
    {
      id: 'private',
      label: tr(language, 'Private', 'خصوصی'),
      description: tr(
        language,
        'Only board members can view this board.',
        'فقط اعضای برد می‌توانند این برد را ببینند.',
      ),
      icon: LockIcon,
    },
    {
      id: 'public',
      label: tr(language, 'Public', 'عمومی'),
      description: tr(
        language,
        'Authenticated users can view this board without joining.',
        'کاربران واردشده بدون عضویت می‌توانند این برد را ببینند.',
      ),
      icon: EyeIcon,
    },
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title={tr(language, 'Board visibility', 'نمایش برد')}
      description={
        canEdit
          ? tr(
              language,
              'Choose whether this board is private or public.',
              'انتخاب کنید این برد خصوصی باشد یا عمومی.',
            )
          : tr(
              language,
              'Only the board owner can change visibility.',
              'فقط مالک برد می‌تواند نمایش برد را تغییر دهد.',
            )
      }
      footer={
        <Button variant="primary" onClick={onClose} disabled={mutation.isPending}>
          {tr(language, 'Done', 'انجام شد')}
        </Button>
      }
    >
      <div className="space-y-3">
        {error && <InlineAlert tone="error" title={error} />}
        <div
          className="grid gap-3"
          role="radiogroup"
          aria-label={tr(language, 'Board visibility', 'نمایش برد')}
        >
          {options.map((option) => {
            const active = option.id === selected;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!canEdit || mutation.isPending}
                onClick={() => {
                  void handleSelect(option.id);
                }}
                className={`flex items-start gap-3 rounded-xl border p-3 text-start transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed ${
                  canEdit && !mutation.isPending ? '' : 'opacity-90'
                } ${
                  active
                    ? 'border-primary bg-primary/10 shadow-sm'
                    : canEdit
                      ? 'border-line bg-surface hover:border-primary/50'
                      : 'border-line bg-surface'
                }`}
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-bg text-text">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-text">{option.label}</span>
                    {active && <CheckIcon className="size-4 shrink-0 text-primary" />}
                  </span>
                  <span className="mt-0.5 block text-xs text-text-muted">{option.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
