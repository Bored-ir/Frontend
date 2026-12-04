import { glassPanelClass } from '../../../shared/ui/glass';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';
import { useProfileFile } from '../profile';
import type { UserProfile } from '../types/profile';
import { useProfileText } from './profile-language';

type ProfileIdentityCardProps = {
  profile: UserProfile;
  authenticatedAvatar?: boolean;
};

export function ProfileIdentityCard({
  profile,
  authenticatedAvatar = false,
}: ProfileIdentityCardProps) {
  const t = useProfileText();
  const avatarFile = useProfileFile(authenticatedAvatar ? profile.avatarUrl : undefined);
  const avatarUrl = authenticatedAvatar ? avatarFile.fileUrl : profile.avatarUrl;

  return (
    <>
      <section
        aria-label={t('User identity')}
        className={`${glassPanelClass} flex min-h-[85px] items-center gap-4 rounded-glass px-4 py-3 sm:gap-5 sm:px-5 sm:py-[14px]`}
      >
        <Avatar
          name={profile.fullName}
          {...(avatarUrl ? { src: avatarUrl } : {})}
          className="size-14 border-0 bg-primary-soft text-base text-primary-foreground sm:size-16"
        />

        <h1 className="min-w-0 text-xl font-semibold tracking-tight text-text sm:text-2xl">
          {profile.fullName}
        </h1>
      </section>
      {authenticatedAvatar && avatarFile.error ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-danger-foreground">
          <p role="alert">
            {t('Unable to load profile photo')}: {avatarFile.error.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            surface="glass"
            onClick={() => void avatarFile.refetch()}
          >
            {t('Try again')}
          </Button>
        </div>
      ) : null}
    </>
  );
}
