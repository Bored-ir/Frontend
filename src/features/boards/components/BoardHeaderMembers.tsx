import { useState } from 'react';
import { tr, type Language } from '../../../shared/config/locale';
import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';
import { UsersIcon } from '../../../shared/ui/primitives/icons';
import type { useBoardMembers } from '../hooks/useBoardQueries';
import { InviteToBoardDialog } from './InviteToBoardDialog';

export function BoardHeaderMembers({
  boardId,
  roster,
  canInvite,
  language,
}: {
  boardId: number;
  roster: Pick<ReturnType<typeof useBoardMembers>, 'data' | 'isPending' | 'isError' | 'refetch'>;
  canInvite: boolean;
  language: Language;
}) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const seen = new Set<number>();
  const people = (roster.data ?? []).flatMap(({ member_id, display_name, avatar }) => {
    if (seen.has(member_id)) return [];
    seen.add(member_id);
    return [{ name: display_name, ...(avatar ? { src: avatar } : {}) }];
  });

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
      {people.length > 0 ? (
        <div role="group" aria-label={tr(language, 'Board members', 'اعضای برد')}>
          <AvatarGroup className="sprint-heading-people [&>span+span]:-ms-1" people={people} />
        </div>
      ) : roster.isPending ? (
        <span role="status" className="text-xs text-text-muted">
          {tr(language, 'Loading members…', 'در حال بارگذاری اعضا…')}
        </span>
      ) : roster.isError ? (
        <Button size="sm" variant="ghost" onClick={() => void roster.refetch()}>
          {tr(language, 'Retry loading members', 'بارگذاری دوباره اعضا')}
        </Button>
      ) : null}
      {canInvite && (
        <>
          <Button
            size="sm"
            className="shrink-0 max-sm:min-h-10"
            leadingIcon={<UsersIcon className="size-4" />}
            onClick={() => setInviteOpen(true)}
          >
            {tr(language, 'Invite', 'دعوت')}
          </Button>
          {inviteOpen && (
            <InviteToBoardDialog
              boardId={boardId}
              language={language}
              onClose={() => setInviteOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
