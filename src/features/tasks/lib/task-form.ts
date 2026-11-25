import { z } from 'zod/mini';
import { taskPriorityValues, taskPriorityConfig } from '../../../shared/lib/task-priority';
import { normalizeDigits } from '../../../shared/lib/normalize-digits';
import { emptyCardFields, syncChecklistFields } from './card-defaults';
import type { TaskColumnOption, TaskInput } from '../types/task-types';

export type TaskDraft = Omit<TaskInput, 'points'> & { points: string };
export type TaskErrors = Partial<
  Record<'title' | 'columnId' | 'points' | 'checklist' | 'submit' | 'dueDate', string>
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
export const taskPriorities = taskPriorityValues.map((value) => ({
  value,
  label: taskPriorityConfig[value].en,
}));

export function makeTaskDraft(columnId: string, initial?: TaskInput): TaskDraft {
  return initial
    ? {
        ...emptyCardFields(),
        ...initial,
        title: initial.title,
        points: initial.points === null ? '' : String(initial.points),
        category: initial.category,
        checklist: initial.checklist.map((item) => ({ ...item, id: crypto.randomUUID() })),
        checklists: initial.checklists.map((group) => ({
          ...group,
          items: group.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
        })),
        memberIds: [...initial.memberIds],
        labelIds: [...initial.labelIds],
        attachments: [...initial.attachments],
      }
    : {
        title: '',
        columnId,
        priority: 'medium',
        assigneeId: '',
        dueDate: null,
        category: '',
        points: '',
        description: '',
        checklist: [],
        ...emptyCardFields(),
      };
}

export function validateTaskDraft(
  draft: TaskDraft,
  columns: readonly TaskColumnOption[],
  locale: 'en' | 'fa',
  example: boolean,
  apiMode = false,
): TaskErrors {
  const fa = locale === 'fa';
  const errors: TaskErrors = {};
  if (!draft.title.trim())
    errors.title = fa
      ? 'عنوان وظیفه را وارد کنید.'
      : example
        ? 'Enter an example task title.'
        : 'Enter a task title.';
  else if (!example && draft.title.trim().length > (apiMode ? 255 : 160))
    errors.title = fa
      ? 'عنوان باید حداکثر ۱۶۰ نویسه باشد.'
      : `Keep the task title within ${apiMode ? 255 : 160} characters.`;
  if (!columns.some((column) => column.id === draft.columnId))
    errors.columnId = fa ? 'یک فهرست موجود را انتخاب کنید.' : 'Choose an available list.';
  const value = normalizeDigits(draft.points).trim();
  if (value && (!Number.isSafeInteger(Number(value)) || Number(value) < (apiMode ? 1 : 0)))
    errors.points = fa
      ? 'امتیاز باید عدد صحیح نامنفی باشد.'
      : apiMode
        ? 'Enter a positive integer number of points.'
        : 'Enter a non-negative integer number of points.';
  if (draft.dueDate && !z.iso.datetime({ offset: true }).safeParse(draft.dueDate).success)
    errors.dueDate = fa
      ? 'تاریخ و زمان را همراه منطقهٔ زمانی وارد کنید.'
      : 'Enter an ISO date-time including Z or a timezone offset.';
  if (draft.checklist.some((item) => !item.label.trim()))
    errors.checklist = fa
      ? 'متن زیرکار را وارد کنید یا ردیف خالی را حذف کنید.'
      : 'Give each subtask a title or remove the empty row.';
  return errors;
}

export function taskInputFromDraft(draft: TaskDraft): TaskInput {
  const checklist = draft.checklist.map((item) => ({ ...item, label: item.label.trim() }));
  const synced = syncChecklistFields({
    checklist,
    checklists: draft.checklists,
  });
  return {
    ...emptyCardFields(),
    ...draft,
    title: draft.title.trim(),
    description: draft.description.trim(),
    points: draft.points.trim() ? Number(normalizeDigits(draft.points)) : null,
    ...synced,
    memberIds: draft.memberIds.length
      ? draft.memberIds
      : draft.assigneeId
        ? [draft.assigneeId]
        : [],
  };
}

function formatAtSourceOffset(
  value: string | null,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const offset = value.endsWith('Z') ? 'UTC' : value.slice(-6);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: offset }).format(date);
}

export function formatTaskDate(value: string | null, locale = 'en-US'): string {
  return formatAtSourceOffset(value, locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A compact card label never changes the full timestamp used by details and adapters. */
export function formatTaskCardDate(value: string | null, locale = 'en-US'): string {
  return formatAtSourceOffset(value, locale, { month: 'short', day: 'numeric' });
}
