import { useEffect, useState } from 'react';

import { Button } from '../../../shared/ui/primitives/Button';

import { mockProfile } from '../api/mock-profile';
import type { ProfileDialog, ProfileEditValues, UserProfile } from '../types/profile';

import { AccountSecurityCard } from './AccountSecurityCard';
import { ChangePasswordModal } from './ChangePasswordModal';
import { EditProfileModal } from './EditProfileModal';
import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';
import { useProfileText } from './profile-language';

export function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(mockProfile);
  const [dialog, setDialog] = useState<ProfileDialog>(null);
  const [avatarObjectUrl, setAvatarObjectUrl] = useState<string | null>(null);

  // Clean up the previously generated avatar URL.
  useEffect(() => {
    return () => {
      if (avatarObjectUrl) {
        URL.revokeObjectURL(avatarObjectUrl);
      }
    };
  }, [avatarObjectUrl]);

  function handleProfileSave(values: ProfileEditValues) {
    const nextAvatarUrl = values.avatarFile ? URL.createObjectURL(values.avatarFile) : undefined;

    if (nextAvatarUrl) {
      setAvatarObjectUrl(nextAvatarUrl);
    }

    setProfile((currentProfile) => ({
      ...currentProfile,

      fullName: values.fullName,
      bio: values.bio,
      skills: values.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),

      ...(nextAvatarUrl ? { avatarUrl: nextAvatarUrl } : {}),

      resume: values.removeResume
        ? null
        : values.resumeFile
          ? {
              fileName: values.resumeFile.name,
              uploaded: true,
              sizeBytes: values.resumeFile.size,
            }
          : currentProfile.resume,
    }));

    setDialog(null);
  }

  return (
    <ProfilePageLayout sidebarProfile={profile}>
      <ProfileContent
        profile={profile}
        dialog={dialog}
        setDialog={setDialog}
        onSave={handleProfileSave}
      />
    </ProfilePageLayout>
  );
}

function ProfileContent({
  profile,
  dialog,
  setDialog,
  onSave,
}: {
  profile: UserProfile;
  dialog: ProfileDialog;
  setDialog: (dialog: ProfileDialog) => void;
  onSave: (values: ProfileEditValues) => void;
}) {
  const t = useProfileText();
  return (
    <>
      <ProfileIdentityCard profile={profile} />

      {/* Profile */}
      <section aria-labelledby="profile-heading" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="profile-heading"
            className="text-lg font-semibold tracking-tight text-text sm:text-xl"
          >
            {t('Profile')}
          </h2>

          <Button size="sm" onClick={() => setDialog('edit-profile')}>
            {t('Edit Profile')}
          </Button>
        </div>

        <ProfileDetailsCard profile={profile} />
      </section>

      {/* Account & Security */}
      <section aria-labelledby="security-heading" className="space-y-2.5">
        <h2
          id="security-heading"
          className="text-lg font-semibold tracking-tight text-text sm:text-xl"
        >
          {t('Account & Security')}
        </h2>

        <AccountSecurityCard onChangePassword={() => setDialog('change-password')} />
      </section>
      {dialog === 'edit-profile' ? (
        <EditProfileModal profile={profile} onClose={() => setDialog(null)} onSave={onSave} />
      ) : null}

      {/* Change Password Modal */}
      {dialog === 'change-password' ? (
        <ChangePasswordModal onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}
