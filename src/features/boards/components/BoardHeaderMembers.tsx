import { useState } from 'react';
import { tr, type Language } from '../../../shared/config/locale';
import { Button } from '../../../shared/ui/primitives/Button';
import { UsersIcon } from '../../../shared/ui/primitives/icons';
import { MemberAvatarGroup, rosterAvatarColors } from '../../profile/profile';
import type { useBoardMembers } from '../hooks/useBoardQueries';
import { BoardMembersPopover, type BoardMemberSummary } from './BoardMembersPopover';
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
  const members: BoardMemberSummary[] = (roster.data ?? []).flatMap(
    ({ member_id, display_name, role_display, avatar_color, avatar_text_color }) => {
      if (seen.has(member_id)) return [];
      seen.add(member_id);
      return [
        {
          id: member_id,
          name: display_name,
          ...(role_display ? { role: role_display } : {}),
          ...rosterAvatarColors({ avatar_color, avatar_text_color }),
        },
      ];
    },
  );

  return (
    <>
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
      {members.length > 0 ? (
        <div
          role="group"
          dir={language === 'fa' ? 'rtl' : 'ltr'}
          aria-label={tr(language, 'Board members', 'اعضای برد')}
        >
          <MemberAvatarGroup
            className="sprint-heading-people"
            people={members}
            overflow={(hidden) => (
              <BoardMembersPopover members={members} hiddenCount={hidden} language={language} />
            )}
          />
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
    </>
  );
}
