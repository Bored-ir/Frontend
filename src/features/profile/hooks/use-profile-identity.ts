import { tr, type Language } from '../../../shared/config/locale';
import { useProfile, useProfileFile } from '../api/profile-api';

export function useProfileIdentity(language: Language) {
  const { data } = useProfile();
  const avatar = useProfileFile(data?.avatar ?? undefined);
  const displayName = data?.display_name.trim() || data?.user_display_name.trim();

  return {
    name: displayName || tr(language, 'Account', 'حساب کاربری'),
    avatarSrc: avatar.error ? undefined : avatar.fileUrl,
    displayName,
    description: data?.bio.trim() || undefined,
  };
}
