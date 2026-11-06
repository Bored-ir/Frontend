import { normalizeDigits } from '../../../shared/lib/normalize-digits';
import type { TaskColumnOption, TaskInput } from '../types/task-types';

export type TaskDraft = Omit<TaskInput, 'points'> & { points: string };
export type TaskErrors = Partial<
  Record<'title' | 'columnId' | 'points' | 'checklist' | 'submit', string>
>;
export const taskCategories = [
  'Frontend',
  'Backend',
  'Security',
  'Design',
  'Mobile',
  'QA',
  'Core',
  'Infra',
  'Auth',
  'DevOps',
  'DB',
];
export const taskPriorities = [
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High Priority' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
] satisfies Array<{ value: TaskInput['priority']; label: string }>;

export function makeTaskDraft(columnId: string, initial?: TaskInput): TaskDraft {
  return initial
    ? {
        ...initial,
        title: initial.title,
        points: initial.points === null ? '' : String(initial.points),
        categories: [...initial.categories],
        checklist: initial.checklist.map((item) => ({ ...item, id: crypto.randomUUID() })),
      }
    : {
        title: '',
        columnId,
        priority: 'medium',
        assigneeId: '',
        dueDate: '',
        categories: [],
        points: '',
        description: '',
        checklist: [],
      };
}

export function validateTaskDraft(
  draft: TaskDraft,
  columns: readonly TaskColumnOption[],
  locale: 'en' | 'fa',
  example: boolean,
): TaskErrors {
  const fa = locale === 'fa';
  const errors: TaskErrors = {};
  if (!draft.title.trim())
    errors.title = fa
      ? 'عنوان وظیفه را وارد کنید.'
      : example
        ? 'Enter an example task title.'
        : 'Enter a task title.';
  else if (!example && draft.title.trim().length > 160)
    errors.title = fa
      ? 'عنوان باید حداکثر ۱۶۰ نویسه باشد.'
      : 'Keep the task title within 160 characters.';
  if (!columns.some((column) => column.id === draft.columnId))
    errors.columnId = fa ? 'یک فهرست موجود را انتخاب کنید.' : 'Choose an available list.';
  const value = normalizeDigits(draft.points).trim();
  if (value && (!Number.isFinite(Number(value)) || Number(value) < 0))
    errors.points = fa ? 'امتیاز باید عددی نامنفی باشد.' : 'Enter a non-negative number of points.';
  if (draft.checklist.some((item) => !item.label.trim()))
    errors.checklist = fa
      ? 'متن زیرکار را وارد کنید یا ردیف خالی را حذف کنید.'
      : 'Give each subtask a title or remove the empty row.';
  return errors;
}

export function taskInputFromDraft(draft: TaskDraft): TaskInput {
  return {
    ...draft,
    title: draft.title.trim(),
    description: draft.description.trim(),
    points: draft.points.trim() ? Number(normalizeDigits(draft.points)) : null,
    checklist: draft.checklist.map((item) => ({ ...item, label: item.label.trim() })),
  };
}

export function formatTaskDate(value: string, locale = 'en-US'): string {
  if (!value) return '';
  const date = taskDate(value);
  return date
    ? new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        calendar: 'gregory',
      }).format(date)
    : value;
}

export function taskDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) return null;
  const result = new Date(year, month - 1, day);
  return result.getFullYear() === year &&
    result.getMonth() === month - 1 &&
    result.getDate() === day
    ? result
    : null;
}

export function dateOnly(value: Date | null): string {
  return value
    ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
    : '';
}
