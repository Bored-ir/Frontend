import { useState } from 'react';

import { ApiHttpError } from '../../../shared/api/http';
import { useSession } from '../../../shared/api/session';
import { Button } from '../../../shared/ui/primitives/Button';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';

import { mapProfile, useProfile, useUpdateProfile } from '../profile';
import type { ProfileEditValues, UserProfile } from '../types/profile';

import { AccountSecurityCard } from './AccountSecurityCard';
import { ChangePasswordModal } from './ChangePasswordModal';
import { EditProfileModal } from './EditProfileModal';
import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';
import { ProfileLanguageProvider } from './ProfileLanguageProvider';
import { useProfileText } from './profile-language';
import type { ProfileLanguage } from './profile-language-context';

const emptyProfile: UserProfile = {
  fullName: 'Account',
  bio: '',
  skills: [],
  memberSince: '',
  phoneNumber: '',
  resume: null,
};

export function ProfilePage({
  embedded = false,
  language = 'en',
}: {
  embedded?: boolean;
  language?: ProfileLanguage;
} = {}) {
  const session = useSession();
  const profileQuery = useProfile();
  const profile = profileQuery.data ? mapProfile(profileQuery.data) : emptyProfile;
  const updateProfile = useUpdateProfile(profile);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  async function handleProfileSave(values: ProfileEditValues) {
    await updateProfile.save(values);
    setEditProfileOpen(false);
  }

  const content = (
    <>
      <ProfileContent
        profile={profile}
        sessionStatus={session.status}
        isPending={profileQuery.isPending}
        error={profileQuery.error}
        onRetry={() => void profileQuery.refetch()}
        changePasswordOpen={changePasswordOpen}
        onChangePasswordOpen={() => setChangePasswordOpen(true)}
        onChangePasswordClose={() => setChangePasswordOpen(false)}
        onEditProfileOpen={() => setEditProfileOpen(true)}
      />
      {editProfileOpen && profileQuery.data ? (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditProfileOpen(false)}
          onSave={handleProfileSave}
        />
      ) : null}
    </>
  );

  return embedded ? (
    <ProfileLanguageProvider language={language}>
      <div className="flex flex-col gap-5 sm:gap-6">{content}</div>
    </ProfileLanguageProvider>
  ) : (
    <ProfilePageLayout sidebarProfile={profile}>{content}</ProfilePageLayout>
  );
}

function ProfileContent({
  profile,
  sessionStatus,
  isPending,
  error,
  onRetry,
  changePasswordOpen,
  onChangePasswordOpen,
  onChangePasswordClose,
  onEditProfileOpen,
}: {
  profile: UserProfile;
  sessionStatus: ReturnType<typeof useSession>['status'];
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
  changePasswordOpen: boolean;
  onChangePasswordOpen: () => void;
  onChangePasswordClose: () => void;
  onEditProfileOpen: () => void;
}) {
  const t = useProfileText();

  if (sessionStatus !== 'authenticated') {
    return (
      <InlineAlert title={t('Sign in required')} tone="warning" surface="glass">
        <p>{t('Sign in to view your profile.')}</p>
        <a className="mt-2 inline-block font-semibold underline" href="/login">
          {t('Go to sign in')}
        </a>
      </InlineAlert>
    );
  }

  if (isPending) {
    return (
      <p className="py-8 text-sm text-text-muted" role="status">
        {t('Loading profile…')}
      </p>
    );
  }

  if (error) {
    const status = error instanceof ApiHttpError ? error.status : null;
    const title =
      status === 401
        ? t('Please log in again')
        : status === 403
          ? t('Access denied')
          : status === 404
            ? t('Profile not found')
            : t('Unable to load your profile');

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

  return (
    <>
      <ProfileIdentityCard profile={profile} authenticatedAvatar />

      <section aria-labelledby="profile-heading" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="profile-heading"
            className="text-lg font-semibold tracking-tight text-text sm:text-xl"
          >
            {t('Profile')}
          </h2>
          <Button size="sm" className="leading-none" onClick={onEditProfileOpen}>
            {t('Edit Profile')}
          </Button>
        </div>
        <ProfileDetailsCard profile={profile} authenticatedFiles />
      </section>

      <section aria-labelledby="security-heading" className="space-y-2.5">
        <h2
          id="security-heading"
          className="text-lg font-semibold tracking-tight text-text sm:text-xl"
        >
          {t('Account & Security')}
        </h2>
        <AccountSecurityCard onChangePassword={onChangePasswordOpen} />
      </section>
      {changePasswordOpen ? <ChangePasswordModal onClose={onChangePasswordClose} /> : null}
    </>
  );
}
