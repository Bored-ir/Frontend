import { tr, type Language } from '../../shared/config/locale';

export type TimelineEntry = {
  id: number;
  actor: string | null;
  action: string;
  description?: string | undefined;
  field?: string | undefined;
  oldValue?: unknown;
  newValue?: unknown;
  createdAt: string;
};

const fieldLabels = {
  is_completed: ['Completion', 'وضعیت تکمیل'],
  description: ['Description', 'توضیحات'],
  board_list: ['Status', 'وضعیت'],
  assignee: ['Assignees', 'مسئولان'],
  priority: ['Priority', 'اولویت'],
  due_date: ['Due date', 'موعد انجام'],
  story_points: ['Story points', 'امتیاز وظیفه'],
  labels: ['Labels', 'برچسب‌ها'],
  title: ['Title', 'عنوان'],
} as const;

const fieldAliases = new Map([
  ['status', 'board_list'],
  ['assignees', 'assignee'],
]);

function fieldKey(field: string) {
  const key = field
    .trim()
    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
    .replace(/[\s.-]+/g, '_')
    .toLowerCase();
  return fieldAliases.get(key) ?? key;
}

function fieldLabel(field: string, locale: Language) {
  if (Object.hasOwn(fieldLabels, field)) {
    const [en, fa] = fieldLabels[field as keyof typeof fieldLabels];
    return tr(locale, en, fa);
  }
  const words = field.replace(/_+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : undefined;
}

const phrases = {
  'card.created': ['created a task', 'وظیفه‌ای ایجاد کرد'],
  'card.deleted': ['deleted a task', 'وظیفه‌ای حذف کرد'],
  'card.moved': ['moved a task', 'وظیفه‌ای جابه‌جا کرد'],
  'card.updated': ['updated a task', 'وظیفه‌ای را به‌روزرسانی کرد'],
  'card.updated.description': ['edited a task description', 'توضیحات وظیفه‌ای را ویرایش کرد'],
  'card.updated.assignee': ['changed task assignees', 'مسئولان وظیفه‌ای را تغییر داد'],
  completed: ['completed a task', 'وظیفه‌ای را تکمیل کرد'],
  reopened: ['reopened a task', 'وظیفه‌ای را بازگشایی کرد'],
  created: ['created an item', 'موردی را ایجاد کرد'],
  deleted: ['deleted an item', 'موردی را حذف کرد'],
  moved: ['moved an item', 'موردی را جابه‌جا کرد'],
  updated: ['updated an item', 'موردی را به‌روزرسانی کرد'],
  unknown: ['performed an activity', 'فعالیتی انجام داد'],
} as const;

type Phrase = keyof typeof phrases;
type Tone = 'neutral' | 'accent' | 'success';
type Change = Pick<TimelineEntry, 'oldValue' | 'newValue'>;
type TaskContext = Change & { title: string };
type Detail =
  | { kind: 'note'; text: string }
  | { kind: 'value'; label: string | undefined; value: string[] }
  | {
      kind: 'transition';
      label: string | undefined;
      before: string[];
      after: string[];
      tone: Tone;
    };

export type PresentedActivity = {
  actor: string;
  action: string;
  subject: { kind: 'title' | 'description'; text: string } | undefined;
  detail: Detail | undefined;
};

function completionValue(value: unknown) {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return undefined;
  const text = value.trim().toLowerCase();
  if (text === 'true') return true;
  if (text === 'false') return false;
}

function actionPhrase(action: string, field: string, change: Change): Phrase {
  if (action === 'card.updated' || action.startsWith('card.updated.')) {
    if (field === 'description') return 'card.updated.description';
    if (field === 'assignee') return 'card.updated.assignee';
    if (field === 'is_completed') {
      const before = completionValue(change.oldValue);
      const after = completionValue(change.newValue);
      if (before === false && after === true) return 'completed';
      if (before === true && after === false) return 'reopened';
    }
    return 'card.updated';
  }
  switch (action) {
    case 'card_created': // Legacy spelling used by the workspace preview.
    case 'card.created':
      return 'card.created';
    case 'card.deleted':
    case 'card.moved':
    case 'created':
    case 'deleted':
    case 'moved':
    case 'updated':
      return action;
    default:
      return 'unknown';
  }
}

function activityDate(value: string, locale: Language) {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  if (!day) return undefined;
  const midnight = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(midnight.getTime()) || !midnight.toISOString().startsWith(day))
    return undefined;
  if (value === day) return formatDate(midnight, locale, 'UTC');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return undefined;
  return formatDate(new Date(value), locale);
}

function formatDate(date: Date, locale: Language, timeZone?: string) {
  if (!Number.isFinite(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

function decodeStructuredValue(value: string): unknown {
  if (!value.startsWith('[') && !value.startsWith('{')) return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    // Accept simple lists serialized with single quotes without interpreting Python expressions.
    if (/^\[\s*'[^'\\]*'(?:\s*,\s*'[^'\\]*')*\s*\]$/.test(value)) {
      return Array.from(value.matchAll(/'([^']*)'/g), ([, item]) => item);
    }
    return /^(?:\{\s*['"}]|\[\s*(?:[[{'"\d-]|true\b|false\b|null\b))/.test(value)
      ? unavailableValue
      : value;
  }
}

const unavailableValue = Symbol('unreadable structure');

function scalarValue(value: unknown, field: string, locale: Language): string | undefined {
  if (value == null) return undefined;
  const state =
    typeof value === 'boolean' || field === 'is_completed' ? completionValue(value) : undefined;
  if (state !== undefined)
    return state ? tr(locale, 'Completed', 'تکمیل‌شده') : tr(locale, 'Incomplete', 'تکمیل‌نشده');
  if (typeof value === 'string') {
    const content = value.trim();
    if (
      ['is_completed', 'due_date', 'story_points'].includes(field) &&
      /^(?:null|none)$/i.test(content)
    )
      return undefined;
    if (field === 'due_date') return activityDate(content, locale) ?? (content || undefined);
    return content || undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value))
    return new Intl.NumberFormat(locale).format(value);
  if (value instanceof Date)
    return formatDate(value, locale) ?? tr(locale, 'Details unavailable', 'جزئیات در دسترس نیست');
  return tr(locale, 'Details unavailable', 'جزئیات در دسترس نیست');
}

function formatValue(value: unknown, field: string, locale: Language) {
  const decoded =
    typeof value === 'string' && field !== 'title' ? decodeStructuredValue(value.trim()) : value;
  const parts = (Array.isArray(decoded) ? decoded : [decoded])
    .map((item: unknown) => scalarValue(item, field, locale))
    .filter((item) => item !== undefined);
  return parts.length ? parts : [tr(locale, 'Not set', 'تنظیم نشده')];
}

function taskContext(
  description: string,
  action: string,
  field: string,
  change: Change,
): TaskContext | undefined {
  if (action === 'card.created' || action === 'card_created' || action === 'card.deleted') {
    const template =
      action === 'card.deleted'
        ? /^Deleted card (['"])([\s\S]+)\1\.?$/
        : /^Created card (['"])([\s\S]+)\1\.?$/;
    const title = template.exec(description)?.[2]?.trim();
    return title ? { title } : undefined;
  }

  const move = action === 'card.moved';
  const start = move
    ? /^Moved card (['"])/.exec(description)
    : /^Changed ([a-z][\w]*) of card (['"])/i.exec(description);
  if (!start || (!move && action !== 'card.updated' && !action.startsWith('card.updated.')))
    return undefined;
  if (!move && field && fieldKey(start[1] ?? '') !== field) return undefined;

  const quote = move ? start[1] : start[2];
  const body = description.slice(start[0].length).replace(/\.$/, '');
  // Match the supplied values literally, even when a title or a description contains quotes.
  if (typeof change.oldValue === 'string' && typeof change.newValue === 'string') {
    const suffix = `${quote} from ${quote}${change.oldValue}${quote} to ${quote}${change.newValue}${quote}`;
    const title = body.endsWith(suffix) && body.slice(0, -suffix.length).trim();
    if (title) return { title };
  }
  // Accept an unambiguous quoted template when structured values are missing or formatted differently.
  const simple =
    quote === '"'
      ? /^([^"]+)" from (?:list )?"([^"]*)" to (?:list )?"([^"]*)"$/
      : /^([^']+)' from (?:list )?'([^']*)' to (?:list )?'([^']*)'$/;
  const match = simple.exec(body);
  const title = match?.[1]?.trim();
  return title ? { title, oldValue: match?.[2], newValue: match?.[3] } : undefined;
}

function activityDetail(
  change: Change,
  phrase: Phrase,
  field: string,
  locale: Language,
  hasTitle: boolean,
): Detail | undefined {
  if (
    phrase === 'unknown' ||
    phrase === 'card.created' ||
    phrase === 'card.deleted' ||
    phrase === 'created' ||
    phrase === 'deleted'
  )
    return undefined;

  if (field === 'description') {
    return hasTitle || phrase !== 'card.updated.description'
      ? { kind: 'note', text: tr(locale, 'Description updated', 'توضیحات به‌روزرسانی شد') }
      : undefined;
  }
  const label =
    phrase === 'card.moved' ||
    phrase === 'card.updated.assignee' ||
    phrase === 'completed' ||
    phrase === 'reopened'
      ? undefined
      : fieldLabel(field, locale);
  if (change.oldValue !== undefined && change.newValue !== undefined) {
    const tone =
      field === 'is_completed' && completionValue(change.newValue) === true
        ? 'success'
        : field === 'board_list'
          ? 'accent'
          : 'neutral';
    return {
      kind: 'transition',
      label,
      before: formatValue(change.oldValue, field, locale),
      after: formatValue(change.newValue, field, locale),
      tone,
    };
  }
  if (change.oldValue !== undefined || change.newValue !== undefined) {
    const isNew = change.newValue !== undefined;
    const valueLabel = isNew
      ? tr(locale, 'New value', 'مقدار جدید')
      : tr(locale, 'Previous value', 'مقدار قبلی');
    return {
      kind: 'value',
      label: label ? `${label} · ${valueLabel}` : valueLabel,
      value: formatValue(isNew ? change.newValue : change.oldValue, field, locale),
    };
  }
  return label ? { kind: 'note', text: label } : undefined;
}

function comparableText(text: string) {
  return text
    .trim()
    .replace(/[.!؟]+$/, '')
    .toLowerCase();
}

function repeatsValues(description: string, { oldValue, newValue }: Change) {
  return (
    typeof oldValue === 'string' &&
    typeof newValue === 'string' &&
    ["'", '"'].some((quote) =>
      description.includes(`from ${quote}${oldValue}${quote} to ${quote}${newValue}${quote}`),
    )
  );
}

export function presentActivity(entry: TimelineEntry, locale: Language): PresentedActivity {
  const code = entry.action.trim().toLowerCase();
  const actionField = code.startsWith('card.updated.') ? code.slice('card.updated.'.length) : '';
  const field = fieldKey(
    entry.field?.trim() || actionField || (code === 'card.moved' ? 'board_list' : ''),
  );
  const description = entry.description?.trim() || '';
  const task = taskContext(description, code, field, entry);
  const change = {
    oldValue: entry.oldValue === undefined ? task?.oldValue : entry.oldValue,
    newValue: entry.newValue === undefined ? task?.newValue : entry.newValue,
  };
  const phrase = actionPhrase(code, field, change);
  const [english, persian] = phrases[phrase];
  const detail =
    !task && repeatsValues(description, change)
      ? undefined
      : activityDetail(change, phrase, field, locale, Boolean(task));
  const descriptionKey = comparableText(description);
  const taskDescriptionKey = phrase.startsWith('card.')
    ? descriptionKey.replace(/\bcard\b/g, 'task')
    : descriptionKey;
  const repeated = [code, english, persian, detail?.kind === 'note' ? detail.text : ''].some(
    (text) => [descriptionKey, taskDescriptionKey].includes(comparableText(text)),
  );
  const titleInChange =
    task &&
    field === 'title' &&
    detail?.kind === 'transition' &&
    (detail.before.includes(task.title) || detail.after.includes(task.title));
  const subject: PresentedActivity['subject'] = task
    ? titleInChange
      ? undefined
      : { kind: 'title', text: task.title }
    : description && !repeated
      ? { kind: 'description', text: description }
      : undefined;

  return {
    actor: entry.actor?.trim() || tr(locale, 'Unknown actor', 'کاربر ناشناس'),
    action: tr(locale, english, persian),
    subject,
    detail,
  };
}
