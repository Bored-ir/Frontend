import { tr, type Language } from '../../config/locale';
import { LogOutIcon, UserIcon } from './HeaderIcons';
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
        icon: <UserIcon className="size-4" />,
        onSelect: onProfile,
      },
      {
        id: 'logout',
        label: tr(language, 'Log out', 'خروج'),
        icon: <LogOutIcon className="size-4" />,
        disabled: !onLogout || Boolean(loggingOut),
        ...(onLogout ? { onSelect: onLogout } : {}),
      },
    ],
  };
}
