import { Button } from '../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { MemberAvatar } from '../../profile/profile';
import type { TaskAssignmentRoster as Roster } from '../types/task-types';

export function TaskAssignmentRoster({
  roster,
  members,
  selection,
  onToggle,
  disabled,
  locale,
}: {
  roster: Roster;
  members: Roster['members'];
  selection: string[];
  onToggle?: ((id: string, selected: boolean) => void) | undefined;
  disabled: boolean;
  locale: 'en' | 'fa';
}) {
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
            {members.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <MemberAvatar userId={member.id} size="sm" {...member} />
                  {onToggle ? (
                    <Checkbox
                      className="min-w-0 break-words"
                      label={member.name}
                      checked={selection.includes(member.id)}
                      onChange={(event) => onToggle(member.id, event.currentTarget.checked)}
                      disabled={disabled}
                    />
                  ) : (
                    <span className="min-w-0 break-words">{member.name}</span>
                  )}
                </div>
                {member.role && <span className="text-xs text-text-muted">{member.role}</span>}
              </li>
            ))}
          </ul>
          {members.length === 0 && <p>{fa ? 'عضوی برگردانده نشد.' : 'No members returned.'}</p>}
        </>
      )}
    </section>
  );
}
