import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { UiSurface } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { Textarea } from '../../../shared/ui/primitives/Input';
import { PencilIcon } from '../../../shared/ui/primitives/icons';
import type { SprintTask } from '../types/task-types';

export function TaskDescription({
  task,
  locale,
  dossier,
  surface = 'solid',
  onSave,
  drafts,
  onDraftsChange: setDrafts,
}: {
  task: SprintTask;
  locale: 'en' | 'fa';
  dossier: boolean;
  surface?: UiSurface;
  onSave: (id: string, description: string) => void | Promise<void>;
  drafts: Record<string, string>;
  onDraftsChange: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const [feedback, setFeedback] = useState<{ id: string; saved: boolean } | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const draft = drafts[task.id];
  const editing = draft !== undefined;
  const fa = locale === 'fa';
  useEffect(() => {
    if (editing) inputRef.current?.focus({ preventScroll: true });
  }, [editing, task.id]);
  async function finish(saved: boolean) {
    if (saving.current) return;
    saving.current = true;
    setPending(true);
    setError('');
    try {
      if (saved && draft !== undefined) await onSave(task.id, draft);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save.');
      return;
    } finally {
      saving.current = false;
      setPending(false);
    }
    setDrafts((current) => {
      const next = { ...current };
      delete next[task.id];
      return next;
    });
    setFeedback({ id: task.id, saved });
    requestAnimationFrame(() => editRef.current?.focus());
  }
  return (
    <section className="sprint-task-description">
      <header>
        <h3>{fa ? 'توضیحات' : dossier ? 'Technical brief' : 'Description'}</h3>
        {!editing && (
          <Button
            ref={editRef}
            variant="ghost"
            size="icon"
            aria-label={fa ? 'ویرایش توضیحات' : 'Edit description'}
            onClick={() => {
              setFeedback(null);
              setDrafts((current) => ({ ...current, [task.id]: task.description }));
            }}
          >
            <PencilIcon />
          </Button>
        )}
      </header>
      {editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void finish(true);
          }}
        >
          <Textarea
            ref={inputRef}
            surface={surface}
            label={fa ? 'توضیحات وظیفه' : 'Task description'}
            value={draft}
            rows={5}
            onChange={(event) =>
              setDrafts((current) => ({ ...current, [task.id]: event.target.value }))
            }
            hint={
              fa
                ? 'پیش‌نویس این وظیفه تا پایان جلسه حفظ می‌شود.'
                : 'Draft kept for this task during this session.'
            }
          />
          <div className="sprint-description-actions">
            <Button type="submit" size="sm" disabled={pending}>
              {fa ? 'ذخیرهٔ توضیحات' : 'Save description'}
            </Button>
            <Button
              variant="outline"
              surface={surface}
              size="sm"
              onClick={() => {
                void finish(false);
              }}
            >
              {fa ? 'انصراف' : 'Cancel description'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="sprint-description-copy" dir="auto">
          {task.description || (fa ? 'توضیحی اضافه نشده است.' : 'No description added yet.')}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {feedback?.id === task.id && (
        <div role="status" className="sprint-description-feedback">
          {feedback.saved
            ? fa
              ? 'توضیحات ذخیره شد.'
              : 'Description saved.'
            : fa
              ? 'تغییرات کنار گذاشته شد.'
              : 'Description changes discarded.'}
        </div>
      )}
    </section>
  );
}
