import { useId, useRef, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField, Textarea, TextInput } from '../../../shared/ui/primitives/Input';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import type { UiSurface } from '../../../shared/ui/glass';
import type {
  TaskColumnOption,
  TaskInput,
  TaskPerson,
  TaskAssignmentRoster,
} from '../types/task-types';
import {
  makeTaskDraft,
  taskInputFromDraft,
  validateTaskDraft,
  type TaskErrors,
} from '../lib/task-form';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import { taskPriorities } from '../lib/task-form';
import { TaskCreateFields } from './TaskCreateFields';
import './task-form.css';

export type CreateTaskModalProps = {
  apiOptions?: {
    labels: Array<{ id: number; name: string; color?: string | null | undefined }>;
    roster: TaskAssignmentRoster;
  };
  editing?: boolean;
  sprintNumber?: number | undefined;
  activeSprint?: boolean;
  disabled?: boolean;
  open: boolean;
  onClose: () => void;
  onCreate: (task: TaskInput) => void | Promise<void>;
  columns: TaskColumnOption[];
  initialColumnId: string;
  people?: TaskPerson[];
  initialTask?: TaskInput;
  presentation?: 'example' | 'sprint';
  /** Header create has no list yet. A column’s add button already chose one. */
  showColumn?: boolean;
  surface?: UiSurface;
  locale?: 'en' | 'fa';
};

/** Extracted from AdvancedKitExamples: one form and validation path for galleries and board. */
export function CreateTaskModal(props: CreateTaskModalProps) {
  // The original gallery retains a cancelled draft. Board sessions start with their new target.
  return (
    <TaskFormDialog
      key={props.presentation === 'example' ? 'example' : props.open ? 'open' : 'closed'}
      {...props}
    />
  );
}

function TaskFormDialog({
  apiOptions,
  editing = false,
  disabled = false,
  open,
  onClose,
  onCreate,
  columns,
  initialColumnId,
  people = [],
  initialTask,
  presentation = 'sprint',
  showColumn = true,
  surface: requestedSurface,
  locale = 'en',
}: CreateTaskModalProps) {
  const example = presentation === 'example';
  const surface = requestedSurface ?? (example ? 'solid' : 'glass');
  const fa = locale === 'fa';
  const toast = useToast();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  const [draft, setDraft] = useState(() =>
    makeTaskDraft(
      initialColumnId,
      apiOptions && initialTask ? { ...initialTask, checklist: [] } : initialTask,
    ),
  );
  const [errors, setErrors] = useState<TaskErrors>({});
  const [pending, setPending] = useState(false);
  const title = editing
    ? fa
      ? 'ویرایش وظیفه'
      : 'Edit task'
    : example
      ? 'Create example task'
      : fa
        ? 'ایجاد وظیفه'
        : 'Create Task';
  const titleLabel = example ? 'Example task title' : fa ? 'عنوان وظیفه' : 'Task summary';
  const columnLabel = example ? 'Example task status' : fa ? 'فهرست / وضعیت' : 'Column / status';
  const errorCount = Object.keys(errors).length;
  async function submit() {
    if (submitting.current || disabled) return;
    const nextErrors = validateTaskDraft(draft, columns, locale, example, Boolean(apiOptions));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      await onCreate(taskInputFromDraft(draft));
      setDraft(makeTaskDraft(initialColumnId));
      setErrors({});
      onClose();
    } catch {
      toast.push({
        title: example ? 'Check the example form' : fa ? 'بررسی اطلاعات' : 'Action required',
        description: editing
          ? fa
            ? 'ذخیرهٔ وظیفه انجام نشد. اطلاعات حفظ شده؛ دوباره تلاش کنید.'
            : 'The task could not be saved. Your draft is preserved. Please try again.'
          : fa
            ? 'ایجاد وظیفه انجام نشد. اطلاعات حفظ شده؛ دوباره تلاش کنید.'
            : 'The task could not be created. Your draft is preserved. Please try again.',
        tone: 'error',
      });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  function close() {
    if (submitting.current) return;
    setErrors({});
    onClose();
  }
  const compact = !example && !editing;
  const description = example ? 'Synthetic gallery data only.' : undefined;
  const priorityOptions = taskPriorities
    .filter((item) => !apiOptions || ['high', 'medium', 'low'].includes(item.value))
    .map((item) => ({ ...item, label: taskPriorityConfig[item.value][locale] }));
  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      {...(description ? { description } : {})}
      classNames={example ? {} : { header: 'task-create-header', body: 'task-create-body' }}
      surface={surface}
      {...(!example ? { className: 'task-create-dialog' } : {})}
      footer={
        <>
          <Button
            variant={example ? 'outline' : 'ghost'}
            surface={surface}
            disabled={pending}
            onClick={close}
          >
            {example ? 'Cancel example' : fa ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={pending}
            disabled={disabled}
            className={example ? undefined : 'board-gradient-button'}
          >
            {editing
              ? fa
                ? 'ذخیره'
                : 'Save task'
              : example
                ? 'Add example'
                : fa
                  ? 'ایجاد وظیفه'
                  : 'Create Task'}
            {!example && errorCount > 0 && (
              <span className="task-form-error-count" aria-hidden="true">
                {errorCount} {fa ? 'خطا' : 'errors'}
              </span>
            )}
          </Button>
        </>
      }
    >
      <form
        ref={formRef}
        id={formId}
        noValidate
        className={example ? 'space-y-4' : 'task-create-form'}
        lang={fa ? 'fa' : 'en'}
        dir={fa ? 'rtl' : 'ltr'}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {errorCount > 0 && (
          <InlineAlert
            title={example ? 'Check the example form' : fa ? 'بررسی اطلاعات' : 'Action required'}
            tone="error"
            announcement="assertive"
          >
            {Object.values(errors).map((error) => (
              <p key={error}>{error}</p>
            ))}
          </InlineAlert>
        )}
        <fieldset className="contents" disabled={disabled || pending}>
          <TextInput
            label={titleLabel}
            name="title"
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            {...(errors.title ? { error: errors.title } : {})}
            surface={surface}
            required
            disabled={pending}
            placeholder={example ? '' : fa ? 'چه کاری باید انجام شود؟' : 'What needs to be done?'}
          />
          {compact ? (
            <>
              <Textarea
                label={fa ? 'توضیحات' : 'Description'}
                name="description"
                value={draft.description}
                rows={3}
                disabled={pending}
                surface={surface}
                placeholder={fa ? 'توضیح کوتاه' : 'Add a short description'}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
              <SelectField
                label={fa ? 'اولویت' : 'Priority'}
                value={draft.priority}
                disabled={pending}
                surface={surface}
                options={priorityOptions}
                onValueChange={(value) => {
                  const priority = taskPriorities.find((item) => item.value === value);
                  if (priority) setDraft({ ...draft, priority: priority.value });
                }}
              />
              {showColumn && (
                <SelectField
                  label={columnLabel}
                  name="columnId"
                  value={draft.columnId}
                  onValueChange={(columnId) => setDraft({ ...draft, columnId })}
                  surface={surface}
                  options={columns.map((column) => ({ value: column.id, label: column.name }))}
                  required
                  requiredLabel={fa ? 'الزامی' : 'Required'}
                  disabled={pending}
                  {...(errors.columnId ? { error: errors.columnId } : {})}
                />
              )}
            </>
          ) : (
            <div className={example ? undefined : 'task-form-grid'}>
              <SelectField
                label={columnLabel}
                name="columnId"
                value={draft.columnId}
                onValueChange={(columnId) => setDraft({ ...draft, columnId })}
                surface={surface}
                options={columns.map((column) => ({ value: column.id, label: column.name }))}
                required
                requiredLabel={fa ? 'الزامی' : 'Required'}
                disabled={pending}
                {...(errors.columnId ? { error: errors.columnId } : {})}
              />
              {!example && (
                <TaskCreateFields
                  apiOptions={apiOptions}
                  draft={draft}
                  onChange={setDraft}
                  errors={errors}
                  people={people}
                  disabled={pending}
                  locale={locale}
                  surface={surface}
                />
              )}
            </div>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
