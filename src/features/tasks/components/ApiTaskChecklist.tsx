import { useRef, useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { Modal } from '../../../shared/ui/overlays/Modal';
import type { SprintTask, TaskChecklistAction } from '../types/task-types';

export function ApiTaskChecklist({
  task,
  canManage,
  canToggle,
  locale,
  onChange,
}: {
  task: SprintTask;
  canManage: boolean;
  canToggle: boolean;
  locale: 'en' | 'fa';
  onChange: (action: TaskChecklistAction) => Promise<void>;
}) {
  const fa = locale === 'fa';
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [remove, setRemove] = useState<TaskChecklistAction | null>(null);
  const busy = useRef(false);
  async function save(action: TaskChecklistAction, done?: () => void) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      await onChange(action);
      done?.();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : fa ? 'ذخیره انجام نشد.' : 'Could not save.',
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="space-y-3" aria-label={fa ? 'چک‌لیست' : 'Checklist'}>
      <h3>{task.checklistTitle ?? (fa ? 'چک‌لیست' : 'Checklist')}</h3>
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={pending} className="space-y-3">
        {canManage && task.checklistId && (
          <Button
            variant="ghost"
            onClick={() => {
              setEditing('title');
              setText(task.checklistTitle ?? '');
            }}
          >
            {fa ? 'ویرایش نام چک‌لیست' : 'Rename checklist'}
          </Button>
        )}
        {task.checklist.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center gap-2">
            <Checkbox
              label={item.label}
              checked={item.completed}
              disabled={!canToggle}
              onChange={(event) => {
                void save({
                  type: 'update-item',
                  id: Number(item.id),
                  is_completed: event.target.checked,
                });
              }}
            />
            <Button
              disabled={!canManage}
              variant="ghost"
              size="sm"
              aria-label={`${fa ? 'ویرایش' : 'Edit item'}: ${item.label}`}
              onClick={() => {
                setEditing(item.id);
                setText(item.label);
              }}
            >
              {fa ? 'ویرایش' : 'Edit'}
            </Button>
            <Button
              disabled={!canManage}
              variant="ghost"
              size="sm"
              aria-label={`${fa ? 'حذف' : 'Delete item'}: ${item.label}`}
              onClick={() => setRemove({ type: 'remove-item', id: Number(item.id) })}
            >
              {fa ? 'حذف' : 'Delete'}
            </Button>
          </div>
        ))}
        {canManage && editing && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save(
                editing === 'title' && task.checklistId
                  ? { type: 'rename', id: task.checklistId, title: text }
                  : { type: 'update-item', id: Number(editing), content: text },
                () => setEditing(null),
              );
            }}
          >
            <TextInput
              label={fa ? 'متن' : 'Checklist text'}
              value={text}
              required
              maxLength={editing === 'title' ? 255 : 500}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" disabled={!text.trim()}>
              {fa ? 'ذخیره' : 'Save checklist text'}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
          </form>
        )}
        {canManage && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save(
                task.checklistId
                  ? { type: 'add-item', id: task.checklistId, content: draft }
                  : { type: 'create', title: draft },
                () => setDraft(''),
              );
            }}
          >
            <TextInput
              label={
                task.checklistId
                  ? fa
                    ? 'زیرکار جدید'
                    : 'New checklist item'
                  : fa
                    ? 'نام چک‌لیست'
                    : 'Checklist title'
              }
              value={draft}
              required
              maxLength={task.checklistId ? 500 : 255}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button type="submit" disabled={!draft.trim()}>
              {task.checklistId
                ? fa
                  ? 'افزودن'
                  : 'Add item'
                : fa
                  ? 'ایجاد چک‌لیست'
                  : 'Create checklist'}
            </Button>
          </form>
        )}
        {canManage && task.checklistId && (
          <Button
            variant="ghost"
            onClick={() => setRemove({ type: 'remove', id: task.checklistId ?? 0 })}
          >
            {fa ? 'حذف چک‌لیست' : 'Delete checklist'}
          </Button>
        )}
      </fieldset>
      <Modal
        open={Boolean(remove)}
        title={fa ? 'تأیید حذف' : 'Confirm deletion'}
        onClose={() => {
          if (!pending) setRemove(null);
        }}
        footer={
          <>
            <Button disabled={pending} onClick={() => setRemove(null)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              disabled={pending || !canManage}
              onClick={() => {
                if (remove) void save(remove, () => setRemove(null));
              }}
            >
              {fa ? 'حذف' : 'Delete permanently'}
            </Button>
          </>
        }
      >
        <p>{fa ? 'این کار قابل بازگشت نیست.' : 'This cannot be undone.'}</p>
        {error && <p role="alert">{error}</p>}
      </Modal>
    </section>
  );
}
