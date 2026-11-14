import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';

import type { ProfileEditValues, UserProfile } from '../types/profile';

import { ProfilePhotoField } from './ProfilePhotoField';
import { ResumeField } from './ResumeField';
import { SkillsField } from './SkillsField';
import { useProfileText } from './profile-language';

type EditProfileModalProps = {
  profile: UserProfile;
  onClose: () => void;
  onSave: (values: ProfileEditValues) => void;
};

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const MAX_RESUME_SIZE = 10 * 1024 * 1024;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif'];

const RESUME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export function EditProfileModal({ profile, onClose, onSave }: EditProfileModalProps) {
  const t = useProfileText();
  const [fullName, setFullName] = useState(profile.fullName);
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState(() => [...new Set(profile.skills)]);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeRemoved, setResumeRemoved] = useState(false);

  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const [avatarPreview, setAvatarPreview] = useState<string>(profile.avatarUrl ?? '');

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
      setAvatarError(t('Choose a JPG, PNG or GIF image.'));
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
    setResumeFile(null);
    setResumeRemoved(true);
    setResumeError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = fullName.trim();

    if (!name) {
      setNameError(t('Full name is required.'));
      return;
    }

    onSave({
      fullName: name,
      bio: bio.trim(),
      skills: skills.join(', '),
      avatarFile,
      resumeFile,
      removeResume: resumeRemoved,
    });
  }

  const formId = 'edit-profile-form';

  return (
    <Modal
      open
      onClose={onClose}
      title={t('Edit Profile')}
      description={t('Update your personal information.')}
      surface="glass"
      size="large"
      className="w-[min(94vw,820px)]! max-w-205! max-h-[calc(100dvh-24px)]!"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" surface="glass" size="sm" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form={formId} size="sm">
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
        <div className="sm:col-start-1 sm:row-start-1">
          <ProfilePhotoField
            name={fullName || profile.fullName}
            previewUrl={avatarPreview}
            error={avatarError}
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
            className="min-h-30 flex-1 resize-none"
            containerClassName="max-w-none flex flex-1 flex-col"
          />
        </div>

        <ResumeField
          resume={resumeRemoved ? null : profile.resume}
          selectedFile={resumeFile}
          error={resumeError}
          onSelect={handleResumeSelect}
          onRemove={handleResumeRemove}
          className="sm:col-start-2 sm:row-start-3"
        />
      </form>
    </Modal>
  );
}
