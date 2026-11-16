import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import type { SidebarGroup } from '../../shared/ui/navigation/sidebar-types';
import { BoardIcon, DashboardIcon, FolderIcon, PlusIcon } from '../../shared/ui/primitives/icons';
import { tr, type Language } from '../../shared/config/locale';
import { StarGlyph } from '../../features/catalog/components/FavoriteButton';
import type { Workspace } from '../../features/catalog/catalog';
export function AppSidebar({
  home,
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
  home: boolean;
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
      variant={home ? 'glass' : 'minimal'}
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
            onSelect: () => onProfile(),
          },
          {
            id: 'logout',
            label: copy('Log out', 'خروج'),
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
