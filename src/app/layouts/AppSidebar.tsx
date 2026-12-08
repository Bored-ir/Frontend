import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import { createSidebarAccount } from '../../shared/ui/navigation/sidebar-account';
import type { SidebarAccount, SidebarGroup } from '../../shared/ui/navigation/sidebar-types';
import { BoardIcon, DashboardIcon, FolderIcon, PlusIcon } from '../../shared/ui/primitives/icons';
import { KarBoardMark } from '../../shared/ui/primitives/KarBoardMark';
import { tr, type Language } from '../../shared/config/locale';
import { StarGlyph } from '../../features/catalog/components/FavoriteButton';
import type { Workspace } from '../../features/catalog/catalog';
export function AppSidebar({
  language,
  currentWorkspaceName,
  workspaces,
  account,
  activeId,
  onNavigate,
  onCreateWorkspace,
  onProfile,
}: {
  language: Language;
  currentWorkspaceName: string | undefined;
  workspaces: Workspace[];
  account: SidebarAccount;
  activeId: string;
  onNavigate: (to: string) => void;
  onCreateWorkspace: () => void;
  onProfile: () => void;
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
      brand={{ name: 'KarBoard', icon: <KarBoardMark /> }}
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
      profile={createSidebarAccount(language, account, onProfile)}
      labels={{
        navigation: copy('Main navigation', 'ناوبری اصلی'),
        expand: copy('Expand', 'باز کردن'),
        collapse: copy('Collapse', 'بستن'),
      }}
    />
  );
}
