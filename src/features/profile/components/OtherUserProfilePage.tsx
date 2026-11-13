import { mockOtherProfiles, mockSharedBoards } from '../api/mock-other-profile';
import { mockProfile } from '../api/mock-profile';

import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';
import { SharedBoardsCard } from './SharedBoardsCard';

type OtherUserProfilePageProps = {
  userId: string;
};

export function OtherUserProfilePage({ userId }: OtherUserProfilePageProps) {
  const profile = mockOtherProfiles[userId];

  if (!profile) {
    return (
      <ProfilePageLayout sidebarProfile={mockProfile}>
        <div className="rounded-glass border border-glass-border bg-glass p-5" role="status">
          <h1 className="text-lg font-semibold text-text">Profile not found</h1>
          <p className="mt-1 text-sm text-text-muted">This user profile is not available.</p>
        </div>
      </ProfilePageLayout>
    );
  }

  return (
    <ProfilePageLayout sidebarProfile={mockProfile}>
      <ProfileIdentityCard profile={profile} />

      <section aria-labelledby="profile-heading" className="space-y-2.5">
        <h2
          id="profile-heading"
          className="text-lg font-semibold tracking-tight text-text sm:text-xl"
        >
          Profile
        </h2>
        <ProfileDetailsCard profile={profile} />
      </section>

      <section aria-labelledby="shared-boards-heading" className="space-y-2.5">
        <div>
          <h2
            id="shared-boards-heading"
            className="text-lg font-semibold tracking-tight text-text sm:text-xl"
          >
            Shared Boards
          </h2>
          <p className="mt-0.5 text-xs text-text-muted sm:text-sm">
            Boards you and {profile.fullName} collaborate on together
          </p>
        </div>
        <SharedBoardsCard boards={mockSharedBoards} />
      </section>
    </ProfilePageLayout>
  );
}
