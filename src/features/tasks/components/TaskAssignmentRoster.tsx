import { Button } from '../../../shared/ui/primitives/Button';
import type { TaskAssignmentRoster as Roster } from '../types/task-types';

export function TaskAssignmentRoster({ roster, locale }: { roster: Roster; locale: 'en' | 'fa' }) {
  const fa = locale === 'fa';
  return (
    <section aria-label={fa ? 'اعضای برد' : 'Board members'} className="space-y-2">
      {roster.status === 'loading' ? (
        <p role="status">{fa ? 'در حال دریافت اعضا…' : 'Loading board members…'}</p>
      ) : roster.status === 'error' ? (
        <p role="alert">
          {fa ? 'دریافت اعضای برد انجام نشد.' : 'Could not load board members.'}{' '}
          <Button onClick={roster.onRetry}>{fa ? 'تلاش دوباره' : 'Retry members'}</Button>
        </p>
      ) : (
        <>
          <ul>
            {roster.members.map((member) => (
              <li key={member.memberId}>
                {member.name} · {member.role}
              </li>
            ))}
          </ul>
          {roster.members.length === 0 && (
            <p>{fa ? 'عضوی برگردانده نشد.' : 'No members returned.'}</p>
          )}
        </>
      )}
      <p role="status">
        {fa
          ? 'افزودن مسئول موقتاً در دسترس نیست. مسئول‌های فعلی حفظ می‌شوند.'
          : 'Adding assignees is temporarily unavailable. Existing assignees are preserved.'}
      </p>
    </section>
  );
}
