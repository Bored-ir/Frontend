import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import {
  applyTheme,
  readInitialTheme,
  themeStorageKey,
  type Theme,
} from '../../../shared/config/theme';
import { Header } from '../../../shared/ui/navigation/Header';
import { navigate } from '../../../shared/hooks/usePathname';
import { FloatingSidebar } from '../../../shared/ui/navigation/FloatingSidebar';
import type { SidebarGroup } from '../../../shared/ui/navigation/sidebar-types';
import {
  BoardIcon,
  CalendarIcon,
  ChartIcon,
  DashboardIcon,
  FolderIcon,
  LockIcon,
  SettingsIcon,
  UsersIcon,
} from '../../../shared/ui/primitives/icons';
import type { UserProfile } from '../types/profile';
import { ProfileLanguageProvider } from './ProfileLanguageProvider';
import { translateProfileText } from './profile-language';
import type { ProfileLanguage } from './profile-language-context';

import './profile-page.css';

const navigationGroups: readonly SidebarGroup[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', href: '/overview', icon: <DashboardIcon /> },
      { id: 'boards', label: 'My Boards', href: '/boards', icon: <BoardIcon /> },
      { id: 'workspaces', label: 'Workspaces', href: '/workspaces', icon: <FolderIcon /> },
    ],
  },
  {
    id: 'insights',
    label: 'Insights',
    items: [
      { id: 'reports', label: 'Reports', href: '/reports', icon: <ChartIcon /> },
      { id: 'team', label: 'Team', href: '/team', icon: <UsersIcon /> },
      { id: 'calendar', label: 'Calendar', href: '/calendar', icon: <CalendarIcon /> },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [{ id: 'profile', label: 'Profile', href: '/profile', icon: <SettingsIcon /> }],
  },
];

type ProfilePageLayoutProps = {
  sidebarProfile: UserProfile;
  children: ReactNode;
};

export function ProfilePageLayout({ sidebarProfile, children }: ProfilePageLayoutProps) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const [language, setLanguage] = useState<ProfileLanguage>(() =>
    typeof window !== 'undefined' && window.localStorage.getItem('tak-ray-language') === 'fa'
      ? 'fa'
      : 'en',
  );
  const t = (text: string) => translateProfileText(language, text);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
    window.localStorage.setItem('tak-ray-language', language);
  }, [language]);

  return (
    <ProfileLanguageProvider language={language}>
      <div
        className="relative flex h-dvh w-full flex-col overflow-hidden bg-bg text-text"
        lang={language}
        dir={language === 'fa' ? 'rtl' : 'ltr'}
      >
        <div aria-hidden className="glass-showcase-backdrop pointer-events-none fixed inset-0" />

        <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 gap-4 overflow-hidden p-3 sm:gap-5 sm:p-5 lg:gap-6 lg:p-6">
          <aside className="hidden h-full min-h-0 shrink-0 lg:block">
            <FloatingSidebar
              className="profile-page-sidebar h-full"
              variant="glass"
              brand={{
                name: 'KarBoard',
                icon: <BoardIcon />,
              }}
              groups={navigationGroups.map((group) => ({
                ...group,
                label: t(group.label),
                items: group.items.map((item) => ({ ...item, label: t(item.label) })),
              }))}
              activeId="profile"
              onNavigate={(id) => navigate(`/${id}`)}
              workspace={{
                name: 'Engineering Team',
                label: t('Current Workspace'),
                icon: <FolderIcon />,
                items: [
                  { id: 'engineering', label: 'Engineering Team' },
                  { id: 'product', label: 'Product Team' },
                ],
              }}
              profile={{
                name: sidebarProfile.fullName,
                description: t('Personal account'),
                menuLabel: t('Account menu'),
                items: [
                  { id: 'profile', label: t('View Profile') },
                  { id: 'settings', label: t('Settings'), icon: <SettingsIcon /> },
                  { id: 'security', label: t('Security'), icon: <LockIcon /> },
                ],
              }}
              labels={{
                navigation: t('Main navigation'),
                expand: t('Expand sidebar'),
                collapse: t('Collapse sidebar'),
              }}
            />
          </aside>

          <div className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1040px] flex-1 flex-col gap-3">
            <Header
              variant="glass"
              surface="glass"
              theme={theme}
              language={language}
              onThemeToggle={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
              onLanguageToggle={() => setLanguage((value) => (value === 'en' ? 'fa' : 'en'))}
              user={{
                name: sidebarProfile.fullName,
                ...(sidebarProfile.avatarUrl ? { avatarUrl: sidebarProfile.avatarUrl } : {}),
              }}
            />
            <main className="profile-main-scroll mx-auto flex min-h-0 w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain py-1 sm:py-2 lg:py-3">
              <div className="mx-auto flex w-[90%] flex-col gap-5 sm:gap-6">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </ProfileLanguageProvider>
  );
}
