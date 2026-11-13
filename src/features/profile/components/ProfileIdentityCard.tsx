import { glassPanelClass } from '../../../shared/ui/glass';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import type { UserProfile } from '../types/profile';

type ProfileIdentityCardProps = {
  profile: UserProfile;
};

export function ProfileIdentityCard({ profile }: ProfileIdentityCardProps) {
  return (
    <section
      aria-label="User identity"
      className={`${glassPanelClass} flex min-h-[85px] items-center gap-4 rounded-glass px-4 py-3 sm:gap-5 sm:px-5 sm:py-[14px]`}
    >
      <Avatar
        name={profile.fullName}
        {...(profile.avatarUrl ? { src: profile.avatarUrl } : {})}
        className="size-14 border-0 bg-primary-soft text-base text-primary-foreground sm:size-16"
      />

      <h1 className="min-w-0 text-xl font-semibold tracking-tight text-text sm:text-2xl">
        {profile.fullName}
      </h1>
    </section>
  );
}
