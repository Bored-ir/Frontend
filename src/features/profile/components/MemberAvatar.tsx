import type { ReactNode } from 'react';
import { useSession } from '../../../shared/api/session';
import { cn } from '../../../shared/lib/cn';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { useMemberAvatar } from '../api/profile-api';
import { memberProfileHref } from '../lib/member-profile-href';

type AvatarSize = 'sm' | 'md' | 'lg';

export type MemberAvatarPerson = {
  id?: string | number;
  name: string;
  src?: string;
  avatarColor?: string;
  avatarTextColor?: string;
};

/**
 * Board member avatar backed by the shared-member avatar endpoint. When the member has no
 * shared avatar (403/404) it keeps the default initials avatar.
 */
export function MemberAvatar({
  userId,
  name,
  size = 'md',
  className,
  linkClassName,
  avatarColor,
  avatarTextColor,
  link = true,
}: {
  userId: string | number | undefined;
  name: string;
  size?: AvatarSize;
  className?: string;
  linkClassName?: string;
  avatarColor?: string;
  avatarTextColor?: string;
  link?: boolean;
}) {
  const { avatarUrl } = useMemberAvatar(userId);
  const session = useSession();
  const colors =
    avatarColor || avatarTextColor
      ? { backgroundColor: avatarColor, color: avatarTextColor }
      : undefined;
  const avatar = (
    <Avatar
      name={name}
      size={size}
      {...(className ? { className } : {})}
      {...(avatarUrl ? { src: avatarUrl } : {})}
      {...(colors ? { style: colors } : {})}
    />
  );
  if (!link || userId === undefined) return avatar;
  return (
    <AppLink
      href={memberProfileHref(userId, session.accountId)}
      className={cn(
        'inline-flex shrink-0 rounded-full focus-visible:outline-none focus-visible:shadow-focus',
        linkClassName,
      )}
    >
      {avatar}
    </AppLink>
  );
}

/** Overlapping member avatars for board rosters and card assignee groups. */
export function MemberAvatarGroup({
  people,
  max = 3,
  className,
  size = 'sm',
  overflow,
}: {
  people: MemberAvatarPerson[];
  max?: number;
  className?: string;
  size?: AvatarSize;
  /** Custom overflow indicator; receives the number of people hidden past `max`. */
  overflow?: (hidden: number) => ReactNode;
}) {
  const visible = people.slice(0, max);
  const overflowCount = people.length - visible.length;

  return (
    <div className={cn('flex items-center', className)}>
      {visible.map((person, index) => {
        const overlap = index > 0 ? '-ms-2' : undefined;
        const key = person.id !== undefined ? String(person.id) : `${person.name}-${index}`;
        return person.id !== undefined ? (
          <MemberAvatar
            key={key}
            userId={person.id}
            size={size}
            {...person}
            {...(overlap ? { linkClassName: overlap } : {})}
          />
        ) : (
          <Avatar
            key={key}
            name={person.name}
            size={size}
            {...(overlap ? { className: overlap } : {})}
            {...(person.src ? { src: person.src } : {})}
          />
        );
      })}
      {overflowCount > 0 ? (
        overflow ? (
          <div className="-ms-2 inline-flex">{overflow(overflowCount)}</div>
        ) : (
          <span className="-ms-2 inline-flex size-7 items-center justify-center rounded-full border border-border bg-surface text-[0.65rem] font-semibold text-text-muted">
            +{overflowCount}
          </span>
        )
      ) : null}
    </div>
  );
}
