import { useRef, useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { Checklist } from '../../../shared/ui/compositions/Checklist';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { MoreIcon, PencilIcon, XIcon } from '../../../shared/ui/primitives/icons';
import { formatChecklistCompletion } from '../lib/task-checklist';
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
  const checklistId = task.checklistId;
  const draftLabel = checklistId
    ? fa
      ? 'زیرکار جدید'
      : 'New checklist item'
    : fa
      ? 'نام چک‌لیست'
      : 'Checklist title';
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
    <div className="min-w-0 space-y-3">
      {error && (
        <p role="alert" className="text-sm text-danger-foreground [overflow-wrap:anywhere]">
          {error}
        </p>
      )}
      <fieldset disabled={pending} className="min-w-0 space-y-3">
        <Checklist
          surface="glass"
          title={task.checklistTitle ?? (fa ? 'چک‌لیست' : 'Checklist')}
          items={task.checklist}
          formatProgress={(completed, total) => formatChecklistCompletion(locale, completed, total)}
          disabled={!canToggle || pending}
          onToggle={(id, completed) => {
            void save({ type: 'update-item', id: Number(id), is_completed: completed });
          }}
          {...(fa
            ? {
                labels: {
                  empty: 'زیرکاری وجود ندارد.',
                  completed: 'تکمیل‌شده',
                  add: 'افزودن',
                  newItem: 'زیرکار جدید',
                },
              }
            : {})}
          itemActions={(item) => (
            <div className="sprint-checklist-item-actions">
              <Button
                disabled={!canManage}
                variant="ghost"
                size="icon"
                aria-label={`${fa ? 'ویرایش' : 'Edit item'}: ${item.label}`}
                onClick={() => {
                  setEditing(item.id);
                  setText(item.label);
                }}
              >
                <PencilIcon />
              </Button>
              <Button
                disabled={!canManage}
                variant="ghost"
                size="icon"
                aria-label={`${fa ? 'حذف' : 'Delete item'}: ${item.label}`}
                onClick={() => setRemove({ type: 'remove-item', id: Number(item.id) })}
              >
                <XIcon />
              </Button>
            </div>
          )}
          headerActions={
            canManage &&
            checklistId && (
              <DropdownMenu
                label={fa ? 'گزینه‌های چک‌لیست' : 'Checklist actions'}
                trigger={
                  <Button variant="ghost" size="icon">
                    <MoreIcon />
                  </Button>
                }
                items={[
                  {
                    id: 'rename',
                    label: fa ? 'ویرایش نام چک‌لیست' : 'Rename checklist',
                    onSelect: () => {
                      setEditing('title');
                      setText(task.checklistTitle ?? '');
                    },
                  },
                  {
                    id: 'delete',
                    label: fa ? 'حذف چک‌لیست' : 'Delete checklist',
                    danger: true,
                    onSelect: () => setRemove({ type: 'remove', id: checklistId }),
                  },
                ]}
              />
            )
          }
        />
        {canManage && editing && (
          <form
            className="flex flex-wrap items-end"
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
              surface="glass"
              containerClassName="w-full min-w-0"
              label={fa ? 'متن' : 'Checklist text'}
              value={text}
              required
              maxLength={editing === 'title' ? 255 : 500}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" size="sm" disabled={!text.trim()}>
              {fa ? 'ذخیره' : 'Save checklist text'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
          </form>
        )}
        {canManage && (
          <form
            className="flex flex-wrap items-end"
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
              surface="glass"
              containerClassName="min-w-0 flex-1"
              aria-label={draftLabel}
              placeholder={
                checklistId ? (fa ? 'افزودن زیرکار…' : 'Add checklist item…') : draftLabel
              }
              value={draft}
              required
              maxLength={task.checklistId ? 500 : 255}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              surface="glass"
              aria-label={checklistId ? (fa ? 'افزودن زیرکار' : 'Add item') : undefined}
              disabled={!draft.trim()}
            >
              {checklistId ? (fa ? 'افزودن' : 'Add') : fa ? 'ایجاد چک‌لیست' : 'Create checklist'}
            </Button>
          </form>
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
    </div>
  );
}
