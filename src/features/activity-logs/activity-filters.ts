import type { TimelineEntry } from './activity-presentation';

export const emptyFilters = { actor: '', action: '', from: '', to: '' };
export type Filters = typeof emptyFilters;

export const actions = [
  ['', 'All events', 'همهٔ رویدادها'],
  ['card.created', 'Task creation', 'ایجاد وظیفه'],
  ['card.updated', 'Task changes', 'ویرایش وظیفه'],
  ['card.updated.assignee', 'Assignment', 'تغییر مسئولان'],
  ['card.updated.is_completed', 'Completion or reopening', 'تکمیل یا بازگشایی'],
  ['card.moved', 'Task moves', 'جابه‌جایی وظیفه'],
  ['card.deleted', 'Task deletion', 'حذف وظیفه'],
  ['card.comment', 'Comments', 'نظرها'],
  ['card.checklist', 'Checklists', 'چک‌لیست‌ها'],
  ['card.attachment', 'Attachments', 'پیوست‌ها'],
  ['board', 'Board changes', 'تغییرات برد'],
  ['board.member', 'Membership', 'اعضا'],
  ['board.label', 'Labels', 'برچسب‌ها'],
  ['list', 'Lists', 'فهرست‌ها'],
  ['other', 'Other events', 'سایر رویدادها'],
] as const;

function matchesCode(code: string, group: string) {
  return (
    code === group ||
    code.startsWith(group + '.') ||
    (group === 'board.member' && code.startsWith('board.member_'))
  );
}

export function matchesActivity(entry: TimelineEntry, filters: Filters) {
  const name = filters.actor.trim().toLocaleLowerCase();
  if (name && !entry.actor?.toLocaleLowerCase().includes(name)) return false;
  const code =
    entry.action === 'card_created'
      ? 'card.created'
      : entry.action === 'card.updated' && entry.field
        ? 'card.updated.' + entry.field
        : entry.action;
  if (filters.action === 'other') {
    if (actions.some(([group]) => group && group !== 'other' && matchesCode(code, group)))
      return false;
  } else if (filters.action && !matchesCode(code, filters.action)) return false;
  // Compare local calendar dates, consistent with the timeline's day headings.
  const date = new Date(entry.createdAt);
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  return (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to);
}
