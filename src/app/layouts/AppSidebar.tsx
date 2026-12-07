import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import type { SidebarGroup } from '../../shared/ui/navigation/sidebar-types';
import { BoardIcon, DashboardIcon, FolderIcon, PlusIcon } from '../../shared/ui/primitives/icons';
import { tr, type Language } from '../../shared/config/locale';
import { StarGlyph } from '../../features/catalog/components/FavoriteButton';
import type { Workspace } from '../../features/catalog/catalog';
export function AppSidebar({
  language,
  currentWorkspaceName,
  workspaces,
  userName,
  activeId,
  loggingOut,
  onNavigate,
  onCreateWorkspace,
  onProfile,
  onLogout,
}: {
  language: Language;
  currentWorkspaceName: string | undefined;
  workspaces: Workspace[];
  userName: string;
  activeId: string;
  loggingOut: boolean;
  onNavigate: (to: string) => void;
  onCreateWorkspace: () => void;
  onProfile: () => void;
  onLogout: () => void;
}) {
  const copy = (en: string, fa: string) => tr(language, en, fa);
  const destinations = [
    { id: '/home', label: copy('Home', 'خانه'), icon: <DashboardIcon /> },
    { id: '/workspaces', label: copy('Workspaces', 'فضاهای کاری'), icon: <FolderIcon /> },
    { id: '/boards', label: copy('My Boards', 'بردهای من'), icon: <BoardIcon /> },
    {
      id: '/boards/starred',
      label: copy('Starred Boards', 'بردهای ستاره‌دار'),
      icon: <StarGlyph />,
    },
  ];
  const groups: SidebarGroup[] = [
    {
      id: 'main',
      label: copy('Navigation', 'ناوبری'),
      items: [
        ...destinations.map((item) => ({ ...item, href: item.id })),
        {
          id: 'create-workspace',
          href: '/workspaces?create=workspace',
          label: copy('Create Workspace', 'ایجاد فضای کاری'),
          icon: <PlusIcon />,
        },
      ],
    },
  ];
  return (
    <FloatingSidebar
      className="app-sidebar catalog-sidebar"
      variant="glass"
      brand={{ name: 'KarBoard', icon: <BoardIcon /> }}
      groups={groups}
      activeId={activeId}
      onNavigate={(id) => {
        if (id === 'create-workspace') onCreateWorkspace();
        else onNavigate(id);
      }}
      workspace={{
        name: currentWorkspaceName ?? copy('All Workspaces', 'همهٔ فضاهای کاری'),
        label: copy('Workspace', 'فضای کاری'),
        icon: <FolderIcon />,
        items: [
          {
            id: 'all',
            label: copy('All Workspaces', 'همهٔ فضاهای کاری'),
            onSelect: () => onNavigate('/workspaces'),
          },
          ...workspaces.map((workspace) => ({
            id: String(workspace.id),
            label: workspace.name,
            onSelect: () => onNavigate(`/workspaces/${workspace.id}`),
          })),
        ],
      }}
      profile={{
        name: userName,
        description: copy('Your account', 'حساب شما'),
        menuLabel: copy('Profile menu', 'منوی پروفایل'),
        items: [
          {
            id: 'profile',
            label: copy('View profile', 'مشاهدهٔ پروفایل'),
            icon: (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="size-4"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            ),
            onSelect: () => onProfile(),
          },
          {
            id: 'logout',
            label: copy('Log out', 'خروج'),
            icon: (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="size-4"
              >
                <path d="M10 17l5-5-5-5m5 5H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
            ),
            disabled: loggingOut,
            onSelect: onLogout,
          },
        ],
      }}
      labels={{
        navigation: copy('Main navigation', 'ناوبری اصلی'),
        expand: copy('Expand', 'باز کردن'),
        collapse: copy('Collapse', 'بستن'),
      }}
    />
  );
}
