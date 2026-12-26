import { FloatingSidebar } from '../../../shared/ui/navigation/FloatingSidebar';
import { DashboardIcon, SettingsIcon } from '../../../shared/ui/primitives/icons';
import { LogOutIcon, UserIcon } from '../../../shared/ui/navigation/HeaderIcons';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import {
  previewGroups,
  previewHref,
  previewLinks,
  previewWorkspaces,
  type PreviewState,
} from './preview-data';

export function PreviewSidebar({
  state,
  update,
  expanded,
  onExpandedChange,
  onProfile,
}: {
  state: PreviewState;
  update: (change: Partial<PreviewState>) => void;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onProfile: () => void;
}) {
  const workspace =
    previewWorkspaces.find((item) => item.id === state.workspace) ?? previewWorkspaces[0];
  const groups = previewGroups.map((group) => ({
    id: group.id,
    label: state.rtl ? group.persian : group.label,
    items: previewLinks
      .filter((link) => link.group === group.id)
      .map((link) => ({
        id: link.id,
        label: state.rtl ? link.persian : link.label,
        href: previewHref({ ...state, view: link.id }),
        icon: <link.icon />,
        ...(link.id === 'sprints' ? { badge: workspace.sprint } : {}),
      })),
  }));
  return (
    <FloatingSidebar
      variant={state.variant}
      brand={{ name: 'KarBoard', icon: <KarBoardMark /> }}
      groups={groups}
      activeId={state.view}
      onNavigate={(view) => update({ view })}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      workspace={{
        name: workspace.name,
        label: state.rtl ? 'فضای کاری' : 'Workspace',
        icon: <DashboardIcon />,
        items: previewWorkspaces.map((item) => ({
          id: item.id,
          label: `${item.name}${item.id === workspace.id ? ' ✓' : ''}`,
          onSelect: () => update({ workspace: item.id }),
        })),
      }}
      profile={{
        name: 'Sarah Chen',
        description: state.rtl ? 'مهندس ارشد' : 'Lead Engineer',
        menuLabel: state.rtl ? 'منوی حساب کاربری' : 'Account menu',
        items: [
          {
            id: 'profile',
            icon: <UserIcon className="size-4" />,
            label: state.rtl ? 'مشاهدهٔ پروفایل نمونه' : 'View sample profile',
            onSelect: onProfile,
          },
          {
            id: 'settings',
            icon: <SettingsIcon className="size-4" />,
            label: state.rtl ? 'تنظیمات' : 'Settings',
            onSelect: () => update({ view: 'settings' }),
          },
          {
            id: 'logout',
            icon: <LogOutIcon className="size-4" />,
            label: state.rtl
              ? 'خروج (در پیش‌نمایش در دسترس نیست)'
              : 'Sign out (unavailable in preview)',
            disabled: true,
          },
        ],
      }}
      labels={{
        navigation: state.rtl ? 'ناوبری فضای کاری' : 'Workspace navigation',
        expand: state.rtl ? 'باز کردن ناوبری' : 'Expand navigation',
        collapse: state.rtl ? 'جمع کردن ناوبری' : 'Collapse navigation',
      }}
      context={{
        eyebrow: state.rtl ? 'اسپرینت جاری · نمونه' : 'Current sprint · Sample',
        title: workspace.sprint,
        status: state.rtl ? 'در حال اجرا' : 'In progress',
        progress: {
          label: state.rtl ? 'تکمیل وظایف نمونه' : 'Sample task completion',
          value: workspace.completed,
          max: workspace.total,
          valueText: state.rtl
            ? `${workspace.completed} از ${workspace.total} وظیفه تکمیل شده`
            : `${workspace.completed} of ${workspace.total} tasks complete`,
        },
      }}
    />
  );
}
