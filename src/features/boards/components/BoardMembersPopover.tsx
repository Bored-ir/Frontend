import { tr, type Language } from '../../../shared/config/locale';
import { navigate } from '../../../shared/hooks/usePathname';
import { useSession } from '../../../shared/api/session';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { MemberAvatar, memberProfileHref } from '../../profile/profile';

export type BoardMemberSummary = {
  id: number;
  name: string;
  role?: string;
  avatarColor?: string;
  avatarTextColor?: string;
};

/**
 * Overflow control for the board header roster. It replaces the static "+n" pill with a button
 * that opens a dropdown listing every member of the board and links each to their profile.
 */
export function BoardMembersPopover({
  members,
  hiddenCount,
  language,
}: {
  members: BoardMemberSummary[];
  hiddenCount: number;
  language: Language;
}) {
  const session = useSession();
  return (
    <DropdownMenu
      label={tr(language, 'Show all members', 'نمایش همهٔ اعضا')}
      trigger={
        <button
          type="button"
          className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-surface-2 text-[0.65rem] font-semibold text-text hover:bg-surface focus-visible:outline-none focus-visible:shadow-focus"
        >
          +{hiddenCount}
        </button>
      }
      items={members.map((member) => ({
        id: String(member.id),
        label: member.role ? `${member.name} · ${member.role}` : member.name,
        icon: <MemberAvatar userId={member.id} size="sm" link={false} {...member} />,
        onSelect: () => navigate(memberProfileHref(member.id, session.accountId)),
      }))}
    />
  );
}
