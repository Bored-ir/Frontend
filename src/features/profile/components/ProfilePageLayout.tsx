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
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { SidebarIcon } from '../../../shared/ui/primitives/icons';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import type { SidebarGroup } from '../../../shared/ui/navigation/sidebar-types';
import {
  BoardIcon,
  DashboardIcon,
  FolderIcon,
  LockIcon,
  SettingsIcon,
} from '../../../shared/ui/primitives/icons';
import { useProfileFile } from '../profile';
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
      { id: 'home', label: 'Home', href: '/home', icon: <DashboardIcon /> },
      { id: 'boards', label: 'My Boards', href: '/boards', icon: <BoardIcon /> },
      { id: 'workspaces', label: 'Workspaces', href: '/workspaces', icon: <FolderIcon /> },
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
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [language, setLanguage] = useState<ProfileLanguage>(() =>
    typeof window !== 'undefined' && window.localStorage.getItem('tak-ray-language') === 'fa'
      ? 'fa'
      : 'en',
  );
  const avatar = useProfileFile(sidebarProfile.avatarUrl);
  const identity = {
    name: sidebarProfile.fullName,
    avatarSrc: avatar.error ? undefined : avatar.fileUrl,
  };
  const t = (text: string) => translateProfileText(language, text);
  const sidebar = (
    <FloatingSidebar
      className="profile-page-sidebar h-full"
      variant="glass"
      brand={{ name: 'KarBoard', icon: <KarBoardMark /> }}
      groups={navigationGroups.map((group) => ({
        ...group,
        label: t(group.label),
        items: group.items.map((item) => ({ ...item, label: t(item.label) })),
      }))}
      activeId="profile"
      onNavigate={(id) => {
        setMobileNavigationOpen(false);
        navigate(`/${id}`);
      }}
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
        ...identity,
        description: sidebarProfile.bio.trim() || undefined,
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
  );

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

        <div className="relative z-10 flex min-h-0 w-full flex-1 overflow-hidden">
          <div className="profile-page-sidebar-shell hidden h-full min-h-0 shrink-0 md:block">
            {sidebar}
          </div>

          <div className="profile-page-main flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex h-full min-h-0 w-full flex-1 flex-col">
              <ToastProvider>
                <div className="profile-page-header-slot">
                  <Button
                    className="profile-page-mobile-navigation"
                    variant="ghost"
                    surface="glass"
                    size="icon"
                    aria-label={t('Open navigation')}
                    onClick={() => setMobileNavigationOpen(true)}
                  >
                    <SidebarIcon className="size-5" />
                  </Button>
                  <Header
                    variant="glass"
                    surface="glass"
                    theme={theme}
                    language={language}
                    onThemeToggle={() =>
                      setTheme((value) => (value === 'light' ? 'dark' : 'light'))
                    }
                    onLanguageToggle={() => setLanguage((value) => (value === 'en' ? 'fa' : 'en'))}
                    user={identity}
                  />
                </div>
              </ToastProvider>
              <main className="profile-main-scroll mx-auto flex min-h-0 w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain py-1 sm:py-2 lg:py-3">
                <div className="mx-auto flex w-[90%] flex-col gap-5 sm:gap-6">{children}</div>
              </main>
            </div>
          </div>
        </div>
        <Modal
          open={mobileNavigationOpen}
          onClose={() => setMobileNavigationOpen(false)}
          title={t('Navigation')}
          closeLabel={t('Close navigation')}
          surface="glass"
          className="profile-page-mobile-sidebar"
        >
          {sidebar}
        </Modal>
      </div>
    </ProfileLanguageProvider>
  );
}
