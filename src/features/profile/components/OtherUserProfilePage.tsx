import { mockOtherProfiles, mockSharedBoards } from '../api/mock-other-profile';
import { mockProfile } from '../api/mock-profile';

import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';
import { SharedBoardsCard } from './SharedBoardsCard';
import { useProfileText } from './profile-language';

type OtherUserProfilePageProps = {
  userId: string;
};

export function OtherUserProfilePage({ userId }: OtherUserProfilePageProps) {
  const profile = mockOtherProfiles[userId];

  if (!profile) {
    return (
      <ProfilePageLayout sidebarProfile={mockProfile}>
        <OtherProfileContent profile={null} />
      </ProfilePageLayout>
    );
  }

  return (
    <ProfilePageLayout sidebarProfile={mockProfile}>
      <OtherProfileContent profile={profile} />
    </ProfilePageLayout>
  );
}

function OtherProfileContent({ profile }: { profile: (typeof mockOtherProfiles)[string] | null }) {
  const t = useProfileText();
  if (!profile)
    return (
      <div className="rounded-glass border border-glass-border bg-glass p-5" role="status">
        <h1 className="text-lg font-semibold text-text">{t('Profile not found')}</h1>
        <p className="mt-1 text-sm text-text-muted">{t('This user profile is not available.')}</p>
      </div>
    );
  return (
    <>
      <ProfileIdentityCard profile={profile} />
      <section aria-labelledby="profile-heading" className="space-y-2.5">
        <h2
          id="profile-heading"
          className="text-lg font-semibold tracking-tight text-text sm:text-xl"
        >
          {t('Profile')}
        </h2>
        <ProfileDetailsCard profile={profile} />
      </section>
      <section aria-labelledby="shared-boards-heading" className="space-y-2.5">
        <div>
          <h2
            id="shared-boards-heading"
            className="text-lg font-semibold tracking-tight text-text sm:text-xl"
          >
            {t('Shared Boards')}
          </h2>
          <p className="mt-0.5 text-xs text-text-muted sm:text-sm">
            {t('Boards you and {name} collaborate on together', { name: profile.fullName })}
          </p>
        </div>
        <SharedBoardsCard boards={mockSharedBoards} />
      </section>
    </>
  );
}
