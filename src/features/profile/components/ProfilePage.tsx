import { useEffect, useState } from 'react';

import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';

import { mockProfile } from '../api/mock-profile';
import type { ProfileDialog, ProfileEditValues, UserProfile } from '../types/profile';

import { AccountSecurityCard } from './AccountSecurityCard';
import { EditProfileModal } from './EditProfileModal';
import { ProfileDetailsCard } from './ProfileDetailsCard';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfilePageLayout } from './ProfilePageLayout';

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
    <>
      <ProfilePageLayout sidebarProfile={profile}>
        <ProfileIdentityCard profile={profile} />

        {/* Profile */}
        <section aria-labelledby="profile-heading" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="profile-heading"
              className="text-lg font-semibold tracking-tight text-text sm:text-xl"
            >
              Profile
            </h2>

            <Button size="sm" onClick={() => setDialog('edit-profile')}>
              Edit Profile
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
            Account &amp; Security
          </h2>

          <AccountSecurityCard onChangePassword={() => setDialog('change-password')} />
        </section>
      </ProfilePageLayout>

      {/* Edit Profile Modal */}
      {dialog === 'edit-profile' ? (
        <EditProfileModal
          profile={profile}
          onClose={() => setDialog(null)}
          onSave={handleProfileSave}
        />
      ) : null}

      {/* Change Password Modal */}
      <Modal
        open={dialog === 'change-password'}
        onClose={() => setDialog(null)}
        title="Change Password"
        description="This action will be implemented in a later development step."
        surface="glass"
        size="standard"
      >
        <div className="rounded-xl border border-glass-border bg-glass-field/70 p-4 text-sm text-text-muted">
          The form is not available yet.
        </div>
      </Modal>
    </>
  );
}
