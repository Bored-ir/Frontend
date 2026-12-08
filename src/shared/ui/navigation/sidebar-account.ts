import { tr, type Language } from '../../config/locale';
import type { SidebarAccount, SidebarProfileConfig } from './sidebar-types';

export function createSidebarAccount(
  language: Language,
  { name, avatarSrc, description, onLogout, loggingOut }: SidebarAccount,
  onProfile: () => void,
): SidebarProfileConfig {
  return {
    name,
    avatarSrc,
    description,
    menuLabel: tr(language, 'Profile menu', 'منوی پروفایل'),
    items: [
      {
        id: 'profile',
        label: tr(language, 'View profile', 'مشاهدهٔ پروفایل'),
        onSelect: onProfile,
      },
      {
        id: 'logout',
        label: tr(language, 'Log out', 'خروج'),
        disabled: !onLogout || Boolean(loggingOut),
        ...(onLogout ? { onSelect: onLogout } : {}),
      },
    ],
  };
}
