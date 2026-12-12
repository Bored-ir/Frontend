import { useMutation } from '@tanstack/react-query';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { getSession } from '../../../../shared/api/session';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { boardApi } from '../../api/board-api';
import {
  buildBoardExportJson,
  downloadBoardJson,
  exportFilename,
  type BoardExportScope,
} from '../../lib/board-export';
import type { BoardColumn, SprintBoardData } from '../../types/board-types';

function exportError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 400:
      return tr(language, 'Invalid sprint range.', 'بازه اسپرینت نامعتبر است.');
    case 403:
      return tr(
        language,
        'You do not have permission to export this board.',
        'اجازه دریافت خروجی از این برد را ندارید.',
      );
    case 404:
      return tr(language, 'Board not found.', 'برد پیدا نشد.');
    default:
      return tr(
        language,
        'Could not export board JSON. Please try again.',
        'دریافت خروجی JSON ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

function downloadRawJson(payload: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function BoardExportModal({
  apiMode,
  data,
  columns,
  currentSprint,
  language,
  onClose,
}: {
  apiMode: boolean;
  data: SprintBoardData;
  columns: BoardColumn[];
  currentSprint: number | undefined;
  language: Language;
  onClose: () => void;
}) {
  const formId = useId();
  const radioName = useId();
  const toast = useToast();
  const submitting = useRef(false);

  const availableSprints = useMemo(() => {
    const maxSprint = Math.max(
      1,
      currentSprint ?? 1,
      data.sprintNumber ?? 1,
      ...data.tasks
        .map((task) => task.sprintNumber)
        .filter((value): value is number => typeof value === 'number' && value >= 1),
    );
    return Array.from({ length: maxSprint }, (_, index) => index + 1);
  }, [currentSprint, data.sprintNumber, data.tasks]);

  const defaultSprint = currentSprint ?? availableSprints[availableSprints.length - 1] ?? 1;

  const [mode, setMode] = useState<'all' | 'range'>('all');
  const [rangeStart, setRangeStart] = useState<number>(defaultSprint);
  const [rangeEnd, setRangeEnd] = useState<number>(defaultSprint);
  const [pickingEnd, setPickingEnd] = useState(false);
  const [error, setError] = useState<string>();

  const exportMutation = useMutation({
    mutationFn: (range?: { start_sprint: number; end_sprint: number }) =>
      boardApi.exportJson(data.boardId, range),
  });

  function close() {
    if (!submitting.current) onClose();
  }

  function handleSprintClick(sprint: number) {
    setError(undefined);
    if (!pickingEnd) {
      setRangeStart(sprint);
      setRangeEnd(sprint);
      setPickingEnd(true);
    } else {
      const start = Math.min(rangeStart, sprint);
      const end = Math.max(rangeStart, sprint);
      setRangeStart(start);
      setRangeEnd(end);
      setPickingEnd(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const scope: BoardExportScope =
      mode === 'all' ? { type: 'all' } : { type: 'range', from: rangeStart, to: rangeEnd };

    const filename =
      mode === 'range' && rangeStart === rangeEnd
        ? `board-${data.boardId}-sprint-${rangeStart}.json`
        : exportFilename(data.boardId, scope);

    if (!apiMode) {
      downloadBoardJson(buildBoardExportJson(data, columns, scope), filename);
      toast.push({
        title: tr(language, 'Board exported as JSON', 'خروجی JSON برد دانلود شد'),
        tone: 'success',
      });
      onClose();
      return;
    }

    const { revision } = getSession();
    submitting.current = true;
    setError(undefined);
    try {
      const range =
        mode === 'range' ? { start_sprint: rangeStart, end_sprint: rangeEnd } : undefined;
      const result = await exportMutation.mutateAsync(range);
      if (getSession().revision !== revision) return;
      downloadRawJson(result, filename);
      toast.push({
        title: tr(language, 'Board exported as JSON', 'خروجی JSON برد دانلود شد'),
        tone: 'success',
      });
      onClose();
    } catch (caught) {
      if (getSession().revision !== revision) return;
      setError(exportError(caught, language));
    } finally {
      submitting.current = false;
    }
  }

  const rangeSummary =
    rangeStart === rangeEnd
      ? tr(
          language,
          `Selected: Sprint ${rangeStart}`,
          `انتخاب‌شده: اسپرینت ${rangeStart.toLocaleString('fa-IR')}`,
        )
      : tr(
          language,
          `Selected: Sprint ${rangeStart} to Sprint ${rangeEnd}`,
          `انتخاب‌شده: اسپرینت ${rangeStart.toLocaleString('fa-IR')} تا اسپرینت ${rangeEnd.toLocaleString('fa-IR')}`,
        );

  return (
    <Modal
      open
      onClose={close}
      title={tr(language, 'Export board as JSON', 'خروجی JSON برد')}
      description={tr(
        language,
        'Export all sprints or select a sprint range.',
        'همه اسپرینت‌ها یا بازه‌ای از اسپرینت‌ها را برای دریافت خروجی انتخاب کنید.',
      )}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={exportMutation.isPending}>
            {tr(language, 'Cancel', 'انصراف')}
          </Button>
          <Button type="submit" form={formId} variant="primary" disabled={exportMutation.isPending}>
            {exportMutation.isPending
              ? tr(language, 'Exporting…', 'در حال دریافت خروجی…')
              : tr(language, 'Download JSON', 'دانلود JSON')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        {error && <InlineAlert tone="error" title={error} />}

        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-text-muted">
            {tr(language, 'Export scope', 'محدوده خروجی')}
          </legend>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface p-3">
            <input
              type="radio"
              name={radioName}
              checked={mode === 'all'}
              onChange={() => {
                setMode('all');
                setError(undefined);
              }}
            />
            <span className="text-sm font-medium text-text">
              {tr(language, 'All of the board', 'کل برد')}
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface p-3">
            <input
              type="radio"
              name={radioName}
              checked={mode === 'range'}
              onChange={() => {
                setMode('range');
                setPickingEnd(false);
                setError(undefined);
              }}
            />
            <span className="text-sm font-medium text-text">
              {tr(language, 'Sprint range', 'بازه اسپرینت')}
            </span>
          </label>
        </fieldset>

        {mode === 'range' && (
          <div className="space-y-2">
            <p className="text-xs text-text-muted">{rangeSummary}</p>
            <div className="flex flex-wrap gap-2">
              {availableSprints.map((sprint) => {
                const inRange = sprint >= rangeStart && sprint <= rangeEnd;
                return (
                  <Button
                    key={sprint}
                    type="button"
                    size="sm"
                    variant={inRange ? 'primary' : 'outline'}
                    onClick={() => handleSprintClick(sprint)}
                  >
                    {tr(language, `Sprint ${sprint}`, `اسپرینت ${sprint.toLocaleString('fa-IR')}`)}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
