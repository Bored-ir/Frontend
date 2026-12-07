import { ApiHttpError } from '../../../shared/api/http';
import { useSession } from '../../../shared/api/session';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { Button } from '../../../shared/ui/primitives/Button';
import { mapProfile, mapSharedMemberProfile, useProfile, useSharedMemberProfile } from '../profile';
import type { UserProfile } from '../types/profile';

import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';
import { ProfileLanguageProvider } from './ProfileLanguageProvider';
import { SharedBoardsCard } from './SharedBoardsCard';
import { useProfileText } from './profile-language';
import type { ProfileLanguage } from './profile-language-context';

type OtherUserProfilePageProps = {
  userId: string;
  embedded?: boolean;
  language?: ProfileLanguage;
};

const emptyCurrentProfile: UserProfile = {
  fullName: 'Account',
  bio: '',
  skills: [],
  memberSince: '',
  phoneNumber: '',
  resume: null,
};

export function OtherUserProfilePage({
  userId,
  embedded = false,
  language = 'en',
}: OtherUserProfilePageProps) {
  const session = useSession();
  const currentProfileQuery = useProfile();
  const memberQuery = useSharedMemberProfile(userId);
  const member = memberQuery.data ? mapSharedMemberProfile(memberQuery.data) : null;
  const currentProfile = currentProfileQuery.data
    ? mapProfile(currentProfileQuery.data)
    : emptyCurrentProfile;
  const content = (
    <>
      <OtherProfileContent
        sessionStatus={session.status}
        isPending={memberQuery.isPending}
        error={memberQuery.error}
        member={member}
        onRetry={() => void memberQuery.refetch()}
      />
    </>
  );

  return embedded ? (
    <ProfileLanguageProvider language={language}>
      <div className="flex flex-col gap-5 sm:gap-6">{content}</div>
    </ProfileLanguageProvider>
  ) : (
    <ProfilePageLayout sidebarProfile={currentProfile}>{content}</ProfilePageLayout>
  );
}

function OtherProfileContent({
  sessionStatus,
  isPending,
  error,
  member,
  onRetry,
}: {
  sessionStatus: ReturnType<typeof useSession>['status'];
  isPending: boolean;
  error: Error | null;
  member: ReturnType<typeof mapSharedMemberProfile> | null;
  onRetry: () => void;
}) {
  const t = useProfileText();
  if (sessionStatus !== 'authenticated')
    return (
      <InlineAlert title={t('Sign in required')} tone="warning" surface="glass">
        <p>{t('Sign in to view your profile.')}</p>
        <a className="mt-2 inline-block font-semibold underline" href="/login">
          {t('Go to sign in')}
        </a>
      </InlineAlert>
    );
  if (isPending)
    return (
      <p className="py-8 text-sm text-text-muted" role="status">
        {t('Loading profile…')}
      </p>
    );
  if (error) {
    const status = error instanceof ApiHttpError ? error.status : null;
    const title =
      status === 401
        ? t('Please log in again')
        : status === 403
          ? t('Access denied')
          : status === 404
            ? t('Profile not found')
            : t('Unable to load this profile');

    return (
      <InlineAlert
        title={title}
        tone="error"
        surface="glass"
        announcement="assertive"
        action={
          <Button variant="outline" size="sm" surface="glass" onClick={onRetry}>
            {t('Try again')}
          </Button>
        }
      >
        <p>{error.message}</p>
      </InlineAlert>
    );
  }
  if (!member)
    return (
      <InlineAlert
        title={t('Profile not found')}
        tone="error"
        surface="glass"
        announcement="assertive"
        action={
          <Button variant="outline" size="sm" surface="glass" onClick={onRetry}>
            {t('Try again')}
          </Button>
        }
      >
        <p>{t('This user profile is not available.')}</p>
      </InlineAlert>
    );

  const { profile, publicBoards, sharedBoards } = member;
  return (
    <>
      <ProfileIdentityCard profile={profile} authenticatedAvatar />
      <section aria-labelledby="profile-heading" className="space-y-2.5">
        <h2
          id="profile-heading"
          className="text-lg font-semibold tracking-tight text-text sm:text-xl"
        >
          {t('Profile')}
        </h2>
        <ProfileDetailsCard profile={profile} authenticatedFiles />
      </section>
      <section aria-labelledby="public-boards-heading" className="space-y-2.5">
        <div>
          <h2
            id="public-boards-heading"
            className="text-lg font-semibold tracking-tight text-text sm:text-xl"
          >
            {t('Public Boards')}
          </h2>
          <p className="mt-0.5 text-xs text-text-muted sm:text-sm">
            {t('Public boards by {name}', { name: profile.fullName })}
          </p>
        </div>
        <SharedBoardsCard boards={publicBoards} emptyMessage={t('No public boards yet.')} />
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
        <SharedBoardsCard boards={sharedBoards} />
      </section>
    </>
  );
}
