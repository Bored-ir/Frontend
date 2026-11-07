import type { ReactNode } from 'react';

import type { DropdownItem } from '../overlays/DropdownMenu';

export const sidebarVariants = ['minimal', 'layered', 'glass', 'compact', 'context'] as const;
export type SidebarVariant = (typeof sidebarVariants)[number];

export type SidebarLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: string;
  disabled?: boolean;
};

export type SidebarGroup = { id: string; label: string; items: readonly SidebarLink[] };

export type FloatingSidebarProps = {
  variant: SidebarVariant;
  /** The board uses the same navigation in an attached application frame. */
  layout?: 'floating' | 'board';
  footer?: ReactNode;
  brand: { name: string; icon: ReactNode };
  groups: readonly SidebarGroup[];
  activeId: string;
  onNavigate?: (id: string) => void;
  workspace: { name: string; label: string; icon: ReactNode; items: DropdownItem[] };
  profile: { name: string; description: string; menuLabel: string; items: DropdownItem[] };
  context?: {
    eyebrow: string;
    title: string;
    status: string;
    progress?: { label: string; value: number; max: number; valueText: string };
  };
  expanded?: boolean;
  /** Reuse the icon rail independently of the surface variant. */
  collapsed?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  labels: { navigation: string; expand: string; collapse: string };
  className?: string;
};
