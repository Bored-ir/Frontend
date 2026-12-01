import { useMemo } from 'react';
import { navigate } from '../../hooks/usePathname';
import { DropdownMenu, type DropdownItem } from '../overlays/DropdownMenu';
import { Avatar } from '../primitives/Avatar';
import { Button } from '../primitives/Button';
import type { HeaderLanguage } from './header-types';
import { BellIcon, LanguageIcon, LogOutIcon, MoonIcon, SunIcon, UserIcon } from './HeaderIcons';
import { NotificationPopover } from '../../../features/notification';

type HeaderActionsProps = {
  language: HeaderLanguage;
  theme: 'light' | 'dark';
  surface: 'solid' | 'glass';
  user: { name: string; avatarUrl?: string };
  onThemeToggle: () => void;
  onLanguageToggle: () => void;
  showNotifications?: boolean;
  onProfile?: () => void;
  onLogout?: () => void;
};

export function HeaderActions({
  language,
  theme,
  surface,
  user,
  onThemeToggle,
  onLanguageToggle,
  onLogout,
  showNotifications = true,
}: HeaderActionsProps) {
  const fa = language === 'fa';
  const legacyNotificationMenu = false;
  const profileItems = useMemo<DropdownItem[]>(
    () => [
      {
        id: 'profile',
        label: fa ? 'مشاهدهٔ پروفایل' : 'View profile',
        icon: <UserIcon className="size-4" />,
        onSelect: () => navigate('/profile'),
      },
      {
        id: 'logout',
        label: fa ? 'خروج از حساب کاربری' : 'Log out',
        icon: <LogOutIcon className="size-4" />,
        ...(onLogout ? { onSelect: onLogout } : {}),
      },
    ],
    [fa, onLogout],
  );
  const mobileAccountItems = useMemo<DropdownItem[]>(
    () => [
      ...profileItems.slice(0, 1),
      {
        id: 'theme',
        label:
          theme === 'light' ? (fa ? 'حالت تیره' : 'Dark mode') : fa ? 'حالت روشن' : 'Light mode',
        icon: theme === 'light' ? <MoonIcon className="size-4" /> : <SunIcon className="size-4" />,
        onSelect: onThemeToggle,
      },
      {
        id: 'language',
        label: fa ? 'تغییر زبان به انگلیسی' : 'Switch language to Persian',
        icon: <LanguageIcon className="size-4" />,
        onSelect: onLanguageToggle,
      },
      ...profileItems.slice(1),
    ],
    [theme, fa, onThemeToggle, onLanguageToggle, profileItems],
  );
  const notificationItems = useMemo<DropdownItem[]>(
    () => [
      {
        id: 'empty',
        label: fa ? 'اعلان‌ها بعداً اضافه می‌شوند' : 'Notifications are coming soon',
        disabled: true,
      },
    ],
    [fa],
  );

  const avatar = (
    <Avatar name={user.name} {...(user.avatarUrl ? { src: user.avatarUrl } : {})} size="md" />
  );

  return (
    <div className="header-actions">
      <Button
        className="header-desktop-action"
        variant="ghost"
        size="icon"
        surface={surface}
        aria-label={fa ? 'تغییر تم' : 'Toggle theme'}
        onClick={onThemeToggle}
      >
        {theme === 'light' ? <MoonIcon className="size-5" /> : <SunIcon className="size-5" />}
      </Button>
      <Button
        className="header-desktop-action"
        variant="ghost"
        size="icon"
        surface={surface}
        aria-label={fa ? 'تغییر زبان به انگلیسی' : 'Switch language to Persian'}
        onClick={onLanguageToggle}
      >
        <LanguageIcon className="size-5" />
      </Button>
      {showNotifications && <NotificationPopover language={language} />}
      {/* notification menu replaced by feature popover */}
      {legacyNotificationMenu && (
        <DropdownMenu
          label={fa ? 'اعلان‌ها' : 'Notifications'}
          items={notificationItems}
          trigger={
            <Button variant="ghost" size="icon" surface={surface} className="header-action-button">
              <BellIcon className="size-5" />
              <span className="header-notification-dot" aria-hidden="true" />
            </Button>
          }
        />
      )}
      <DropdownMenu
        className="header-desktop-account"
        label={fa ? 'منوی حساب کاربری' : 'Account menu'}
        items={profileItems}
        trigger={
          <button type="button" className="header-avatar-trigger">
            {avatar}
          </button>
        }
      />
      <DropdownMenu
        className="header-mobile-account"
        label={fa ? 'منوی حساب کاربری' : 'Account menu'}
        items={mobileAccountItems}
        trigger={
          <button type="button" className="header-avatar-trigger">
            {avatar}
          </button>
        }
      />
    </div>
  );
}
