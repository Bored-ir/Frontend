import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';

import { useProfileFile } from '../profile';
import type { ProfileEditValues, UserProfile } from '../types/profile';

import { ProfilePhotoField } from './ProfilePhotoField';
import { ResumeField } from './ResumeField';
import { SkillsField } from './SkillsField';
import { useProfileText } from './profile-language';

type EditProfileModalProps = {
  profile: UserProfile;
  onClose: () => void;
  onSave: (values: ProfileEditValues) => Promise<void>;
};

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const MAX_RESUME_SIZE = 10 * 1024 * 1024;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const RESUME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export function EditProfileModal({ profile, onClose, onSave }: EditProfileModalProps) {
  const t = useProfileText();
  const avatarQuery = useProfileFile(profile.avatarUrl);
  const [fullName, setFullName] = useState(profile.fullName);
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState(() => [...new Set(profile.skills)]);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [resumeRemoved, setResumeRemoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const [avatarPreview, setAvatarPreview] = useState<string>();

  const avatarUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (avatarUrlRef.current) {
        URL.revokeObjectURL(avatarUrlRef.current);
      }
    };
  }, []);

  function handleAvatarSelect(file: File | null) {
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      setAvatarError(t('Choose a JPG, PNG, GIF or WEBP image.'));
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setAvatarError(t('Maximum image size is 5 MB.'));
      return;
    }

    setAvatarError(null);

    if (avatarUrlRef.current) {
      URL.revokeObjectURL(avatarUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    avatarUrlRef.current = previewUrl;

    setAvatarPreview(previewUrl);
    setAvatarFile(file);
    setAvatarRemoved(false);
  }

  function handleAvatarRemove() {
    const removingSavedAvatar = avatarFile === null && Boolean(profile.avatarUrl);
    if (avatarUrlRef.current) {
      URL.revokeObjectURL(avatarUrlRef.current);
      avatarUrlRef.current = null;
    }

    setAvatarPreview(undefined);
    setAvatarFile(null);
    setAvatarRemoved(removingSavedAvatar);
    setAvatarError(null);
  }

  function handleAvatarRestore() {
    setAvatarRemoved(false);
  }

  function handleResumeSelect(file: File | null) {
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    const validExtension = ['pdf', 'doc', 'docx'].includes(extension ?? '');
    const validType = !file.type || RESUME_TYPES.includes(file.type);

    if (!validExtension || !validType) {
      setResumeError(t('Choose a PDF, DOC or DOCX file.'));
      return;
    }

    if (file.size > MAX_RESUME_SIZE) {
      setResumeError(t('Maximum resume size is 10 MB.'));
      return;
    }

    setResumeError(null);
    setResumeFile(file);
    setResumeRemoved(false);
  }

  function handleResumeRemove() {
    const removingSavedResume = resumeFile === null && Boolean(profile.resume);
    setResumeFile(null);
    setResumeRemoved(removingSavedResume);
    setResumeError(null);
  }

  function handleResumeRestore() {
    setResumeRemoved(false);
  }

  function handleClose() {
    if (!saving) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const name = fullName.trim();

    if (!name) {
      setNameError(t('Full name is required.'));
      return;
    }
    if (avatarError || resumeError) return;

    setSaveError(null);
    setSaving(true);
    try {
      await onSave({
        fullName: name,
        bio: bio.trim(),
        skills: skills.join(', '),
        avatarFile,
        resumeFile,
        avatarRemoved,
        resumeRemoved,
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save profile changes.'));
    } finally {
      setSaving(false);
    }
  }

  const formId = 'edit-profile-form';
  const photoPreviewUrl = avatarRemoved ? undefined : (avatarPreview ?? avatarQuery.fileUrl);
  const photoError =
    avatarError ??
    (!avatarFile && avatarQuery.error
      ? `${t('Unable to load profile photo')}: ${avatarQuery.error.message}`
      : null);

  return (
    <Modal
      open
      onClose={handleClose}
      title={t('Edit Profile')}
      description={t('Update your personal information.')}
      surface="glass"
      size="large"
      className="w-[min(94vw,820px)]! max-w-205! max-h-[calc(100dvh-24px)]!"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            surface="glass"
            size="sm"
            disabled={saving}
            onClick={handleClose}
          >
            {t('Cancel')}
          </Button>
          <Button type="submit" form={formId} size="sm" loading={saving} disabled={saving}>
            {t('Save Changes')}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        className="grid gap-4 sm:grid-cols-2 sm:grid-rows-[auto_auto_minmax(0,1fr)] sm:gap-x-6"
      >
        <fieldset disabled={saving} className="contents">
          <div className="sm:col-start-1 sm:row-start-1">
            <ProfilePhotoField
              title={t('Profile Photo')}
              changeLabel={t('Change Photo')}
              hint={t('JPG, PNG, GIF or WEBP. Max 5 MB.')}
              chooseLabel={t('Choose profile photo')}
              name={fullName || profile.fullName}
              {...(photoPreviewUrl ? { previewUrl: photoPreviewUrl } : {})}
              error={photoError}
              isLoading={
                avatarQuery.isFetching && Boolean(profile.avatarUrl) && !avatarQuery.fileUrl
              }
              retryLabel={t('Try again')}
              loadingLabel={t('Loading profile photo…')}
              {...(avatarQuery.error ? { onRetry: () => void avatarQuery.refetch() } : {})}
              {...(!avatarRemoved && (profile.avatarUrl || avatarFile)
                ? { onRemove: handleAvatarRemove, removeLabel: t('Remove Photo') }
                : {})}
              {...(avatarRemoved && profile.avatarUrl
                ? { onRestore: handleAvatarRestore, restoreLabel: t('Restore Photo') }
                : {})}
              onSelect={handleAvatarSelect}
            />
          </div>

          <div className="min-h-0 sm:col-start-2 sm:row-start-1 sm:row-span-2">
            <SkillsField skills={skills} onChange={setSkills} />
          </div>

          <TextInput
            {...(nameError ? { error: nameError } : {})}
            label={t('Full Name')}
            surface="glass"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              if (event.target.value.trim()) setNameError(null);
            }}
            autoComplete="name"
            dir="auto"
            containerClassName="max-w-none sm:col-start-1 sm:row-start-2"
          />

          <div className="flex min-h-0 flex-col sm:col-start-1 sm:row-start-3">
            <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium text-text">
              {t('Bio')}
            </label>
            <Textarea
              id="profile-bio"
              surface="glass"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={4}
              dir="auto"
              className="min-h-30 flex-1 resize-none"
              containerClassName="max-w-none flex flex-1 flex-col"
            />
          </div>

          <ResumeField
            resume={profile.resume}
            selectedFile={resumeFile}
            isRemoved={resumeRemoved}
            error={resumeError}
            restoreLabel={t('Restore')}
            labels={{
              title: t('Resume'),
              ready: t('Ready'),
              uploaded: t('Uploaded'),
              fileType: t('PDF / Word file'),
              replace: t('Replace'),
              remove: t('Remove'),
              noFile: t('No resume attached'),
              upload: t('Upload Resume'),
              chooseFile: t('Choose resume file'),
            }}
            onSelect={handleResumeSelect}
            onRemove={handleResumeRemove}
            {...(resumeRemoved && profile.resume ? { onRestore: handleResumeRestore } : {})}
            className="sm:col-start-2 sm:row-start-3"
          />
        </fieldset>
        {saveError ? (
          <p className="text-sm text-danger-foreground sm:col-span-2" role="alert">
            {saveError}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
