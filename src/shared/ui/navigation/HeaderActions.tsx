import { type ReactNode, useMemo } from 'react';
import type { ProfileTheme } from '../../config/theme';
import { profileThemePalettes } from '../../config/palettes';
import { navigate } from '../../hooks/usePathname';
import { DropdownMenu, type DropdownItem } from '../overlays/DropdownMenu';
import { Avatar } from '../primitives/Avatar';
import { Button } from '../primitives/Button';
import type { AccountIdentity, HeaderLanguage } from './header-types';
import { LanguageIcon, LogOutIcon, MoonIcon, SunIcon, UserIcon } from './HeaderIcons';
import { NotificationPopover } from '../../../features/notification';

type HeaderActionsProps = {
  language: HeaderLanguage;
  theme: 'light' | 'dark';
  surface: 'solid' | 'glass';
  user: AccountIdentity;
  onThemeToggle: () => void;
  profileTheme: ProfileTheme;
  onProfileThemeChange?: (theme: ProfileTheme) => void;
  themeControlsDisabled?: boolean;
  onLanguageToggle: () => void;
  children?: ReactNode;
  notifications?: ReactNode;
  showNotifications?: boolean;
  showLogout?: boolean;
  onViewProfile?: () => void;
  onLogout?: () => void;
};

export function HeaderActions({
  language,
  theme,
  surface,
  user,
  onThemeToggle,
  profileTheme,
  onProfileThemeChange,
  themeControlsDisabled = false,
  onLanguageToggle,
  onViewProfile,
  onLogout,
  children,
  notifications,
  showNotifications = true,
  showLogout = true,
}: HeaderActionsProps) {
  const fa = language === 'fa';
  const profileItems = useMemo<DropdownItem[]>(
    () => [
      {
        id: 'profile',
        label: fa ? 'مشاهدهٔ پروفایل' : 'View profile',
        icon: <UserIcon className="size-4" />,
        onSelect: onViewProfile ?? (() => navigate('/profile')),
      },
      ...(onProfileThemeChange
        ? [
            {
              id: 'theme-picker',
              label: fa ? 'تغییر تم' : 'Change theme',
              disabled: themeControlsDisabled,
              children: profileThemePalettes.map(({ id, name, light, dark }) => ({
                id,
                label: fa ? name.fa : name.en,
                checked: profileTheme === id,
                icon: (
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: theme === 'light' ? light.primary : dark.primary }}
                  />
                ),
                onSelect: () => onProfileThemeChange(id),
              })),
            },
          ]
        : []),
      ...(showLogout
        ? [
            {
              id: 'logout',
              label: fa ? 'خروج از حساب کاربری' : 'Log out',
              icon: <LogOutIcon className="size-4" />,
              ...(onLogout ? { onSelect: onLogout } : {}),
            },
          ]
        : []),
    ],
    [
      fa,
      onViewProfile,
      onLogout,
      showLogout,
      profileTheme,
      onProfileThemeChange,
      theme,
      themeControlsDisabled,
    ],
  );
  const mobileAccountItems = useMemo<DropdownItem[]>(
    () => [
      ...profileItems.slice(0, 1),
      {
        id: 'theme',
        label:
          theme === 'light' ? (fa ? 'حالت تیره' : 'Dark mode') : fa ? 'حالت روشن' : 'Light mode',
        icon: theme === 'light' ? <MoonIcon className="size-4" /> : <SunIcon className="size-4" />,
        disabled: themeControlsDisabled,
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
    [theme, fa, onThemeToggle, onLanguageToggle, profileItems, themeControlsDisabled],
  );
  const avatar = (
    <Avatar name={user.name} {...(user.avatarSrc ? { src: user.avatarSrc } : {})} size="md" />
  );

  return (
    <div className="header-actions">
      {children}
      <Button
        className="header-desktop-action"
        variant="ghost"
        size="icon"
        surface={surface}
        aria-label={fa ? 'تغییر تم' : 'Toggle theme'}
        disabled={themeControlsDisabled}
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
      {showNotifications && (notifications ?? <NotificationPopover language={language} />)}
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
