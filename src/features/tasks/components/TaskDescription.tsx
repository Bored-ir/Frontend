import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { UiSurface } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { Textarea } from '../../../shared/ui/primitives/Input';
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
  onSave: (id: string, description: string) => void;
  drafts: Record<string, string>;
  onDraftsChange: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [feedback, setFeedback] = useState<{ id: string; saved: boolean } | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const draft = drafts[task.id];
  const editing = draft !== undefined;
  const fa = locale === 'fa';
  useEffect(() => {
    if (editing) inputRef.current?.focus({ preventScroll: true });
  }, [editing, task.id]);
  function finish(saved: boolean) {
    if (saved && draft !== undefined) onSave(task.id, draft);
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
            surface={surface}
            size="sm"
            onClick={() => {
              setFeedback(null);
              setDrafts((current) => ({ ...current, [task.id]: task.description }));
            }}
          >
            {fa ? 'ویرایش توضیحات' : 'Edit description'}
          </Button>
        )}
      </header>
      {editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            finish(true);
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
            <Button type="submit" size="sm">
              {fa ? 'ذخیرهٔ توضیحات' : 'Save description'}
            </Button>
            <Button variant="outline" surface={surface} size="sm" onClick={() => finish(false)}>
              {fa ? 'انصراف' : 'Cancel description'}
            </Button>
          </div>
        </form>
      ) : (
        <p>{task.description || (fa ? 'توضیحی اضافه نشده است.' : 'No description added yet.')}</p>
      )}
      {feedback?.id === task.id && (
        <div role="status" className="sprint-description-feedback">
          {feedback.saved
            ? fa
              ? 'توضیحات در این جلسه ذخیره شد.'
              : 'Description saved for this session.'
            : fa
              ? 'تغییرات کنار گذاشته شد.'
              : 'Description changes discarded.'}
        </div>
      )}
    </section>
  );
}
