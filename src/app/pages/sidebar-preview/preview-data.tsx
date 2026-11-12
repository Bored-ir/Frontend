import { isTheme, readInitialTheme, type Theme } from '../../../shared/config/theme';
import {
  BoardIcon,
  ChartIcon,
  CommentIcon,
  DashboardIcon,
  SettingsIcon,
  SprintIcon,
} from '../../../shared/ui/primitives/icons';
import type { SidebarVariant } from '../../../shared/ui/navigation/sidebar-types';

type SidebarDesign = {
  id: SidebarVariant;
  number: string;
  name: string;
  short: string;
  description: string;
  details: string[];
};

export const designs: [SidebarDesign, ...SidebarDesign[]] = [
  {
    id: 'minimal',
    number: '01',
    name: 'Minimal Sidebar',
    short: 'Room to breathe',
    description:
      'One quiet, full-height surface. A soft purple selection and generous negative space keep the focus on your work.',
    details: ['Full-height surface', 'Muted selection', 'Integrated profile'],
  },
  {
    id: 'layered',
    number: '02',
    name: 'Layered Surfaces',
    short: 'A place for everything',
    description:
      'A workspace tile, inset navigation well and separate profile card bring a subtle, tactile hierarchy to the everyday.',
    details: ['Inset navigation well', 'Raised workspace tile', 'Separate identity card'],
  },
  {
    id: 'glass',
    number: '03',
    name: 'Glass Sidebar',
    short: 'A softer perspective',
    description:
      'The glass kit’s frosted surface lets a soft gradient scene shine through. Luminous edges, a satin highlight and translucent controls bring the same depth to your navigation.',
    details: ['Shared glass-kit surfaces', '24px blur and satin highlights', 'Opaque fallback'],
  },
  {
    id: 'compact',
    number: '04',
    name: 'Compact Rail',
    short: 'More space for your work',
    description:
      'An icon rail keeps the essentials close. Expand it with the panel button to reveal every label and navigation group.',
    details: ['76px icon rail', 'Click to expand', 'Keyboard tooltips'],
  },
  {
    id: 'context',
    number: '05',
    name: 'Workspace Context',
    short: 'The bigger picture',
    description:
      'Clear navigation groups and an at-a-glance sprint summary keep your workspace and current delivery in view.',
    details: ['Grouped navigation', 'Sprint context', 'Completion summary'],
  },
];

// Screenshot-sourced identities and labels, isolated to this local design gallery.
// No product routes, authenticated users or server observations exist in this repository yet.
export const previewWorkspaces = [
  { id: 'core', name: 'Core Team', sprint: 'Sprint 09', completed: 8, total: 12 },
  { id: 'acme', name: 'Acme Core Engine', sprint: 'Sprint Alpha', completed: 3, total: 8 },
] as const;

export const previewLinks = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    persian: 'داشبورد',
    icon: DashboardIcon,
    group: 'overview',
  },
  { id: 'sprints', label: 'Sprints', persian: 'اسپرینت‌ها', icon: SprintIcon, group: 'delivery' },
  { id: 'board', label: 'Trello Board', persian: 'برد ترلو', icon: BoardIcon, group: 'delivery' },
  {
    id: 'burndown',
    label: 'Burndown Chart',
    persian: 'نمودار برن‌داون',
    icon: ChartIcon,
    group: 'delivery',
  },
  { id: 'retro', label: 'Retrospective', persian: 'بازنگری', icon: CommentIcon, group: 'delivery' },
  { id: 'settings', label: 'Settings', persian: 'تنظیمات', icon: SettingsIcon, group: 'workspace' },
] as const;

export const previewGroups = [
  { id: 'overview', label: 'Overview', persian: 'نمای کلی' },
  { id: 'delivery', label: 'Project', persian: 'پروژه' },
  { id: 'workspace', label: 'Workspace', persian: 'فضای کاری' },
] as const;

export type PreviewState = {
  variant: SidebarVariant;
  theme: Theme;
  view: string;
  workspace: string;
  rtl: boolean;
  mobile: boolean;
};

export function previewHref(state: PreviewState) {
  const query = new URLSearchParams({
    variant: state.variant,
    theme: state.theme,
    view: state.view,
    workspace: state.workspace,
    direction: state.rtl ? 'rtl' : 'ltr',
    viewport: state.mobile ? 'mobile' : 'desktop',
  });
  return `/ui-kit-sidebars?${query}`;
}

export function readPreviewState(): PreviewState {
  const query = new URLSearchParams(window.location.search);
  const theme = query.get('theme');
  return {
    variant: designs.find((design) => design.id === query.get('variant'))?.id ?? 'minimal',
    theme: isTheme(theme) ? theme : readInitialTheme(),
    view: previewLinks.find((link) => link.id === query.get('view'))?.id ?? 'board',
    workspace:
      previewWorkspaces.find((workspace) => workspace.id === query.get('workspace'))?.id ?? 'core',
    rtl: query.get('direction') === 'rtl',
    mobile: query.get('viewport') === 'mobile',
  };
}
