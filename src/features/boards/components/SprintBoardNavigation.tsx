import { GlobalSprintSelector } from './GlobalSprintSelector';
import { useEffect, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { navigate, sprintPages, type SprintPage } from '../../../shared/hooks/usePathname';
import { createSidebarAccount } from '../../../shared/ui/navigation/sidebar-account';
import type { SidebarAccount } from '../../../shared/ui/navigation/sidebar-types';
import { FloatingSidebar } from '../../../shared/ui/navigation/FloatingSidebar';
import { Button } from '../../../shared/ui/primitives/Button';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import {
  BoardIcon,
  ChartIcon,
  InfoIcon,
  ChecklistIcon,
  CommentIcon,
  CsvFileIcon,
  SprintIcon,
  SidebarIcon,
  XIcon,
} from '../../../shared/ui/primitives/icons';
import { boardCopy, sprintPageLabels } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

export type SprintNavigation = {
  activePage: SprintPage;
  links: Partial<Record<SprintPage, string>>;
};

export type SprintSidebarSelection = {
  boardName: string;
  validate?: (number: number) => Promise<boolean>;
  number: number | undefined;
  currentNumber?: number | undefined;
  onChange?: ((number: number) => void) | undefined;
};

const pageIcons = {
  board: BoardIcon,
  info: InfoIcon,
  retrospective: CommentIcon,
  burndown: ChartIcon,
  logs: ChecklistIcon,
  'csv-to-card': CsvFileIcon,
};

export function SprintBoardNavigation({
  open,
  apiMode = false,
  account,
  locale,
  sprint,
  presentation,
  navigation,
  onOpen,
  onClose,
  onProfile,
}: {
  open: boolean;
  apiMode?: boolean;
  account: SidebarAccount;
  locale: BoardLocale;
  sprint: SprintSidebarSelection;
  presentation: 'inline' | 'drawer';
  navigation: SprintNavigation;
  onOpen: () => void;
  onClose: () => void;
  onProfile: () => void;
}) {
  const copy = boardCopy[locale];
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(
      () => {
        setClosing(false);
        onClose();
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180,
    );
    return () => window.clearTimeout(timer);
  }, [closing, onClose]);
  const sidebar = (
    <FloatingSidebar
      className="app-sidebar sprint-sidebar"
      variant="glass"
      collapsed={presentation === 'inline' && !open}
      brand={{ name: 'KarBoard', icon: <KarBoardMark />, href: '/home' }}
      activeId={navigation.activePage}
      workspaceControl={
        <GlobalSprintSelector
          locale={locale}
          compact={presentation === 'inline' && !open}
          sprint={{
            ...sprint,
            onChange: (number) => {
              sprint.onChange?.(number);
              if (presentation === 'drawer') onClose();
            },
          }}
        />
      }
      groups={[
        {
          id: 'main',
          label: copy.workspace,
          items: sprintPages.flatMap((id) => {
            const href = navigation.links[id];
            const Icon = pageIcons[id];
            return href ? [{ id, href, label: sprintPageLabels[locale][id], icon: <Icon /> }] : [];
          }),
        },
      ]}
      onNavigate={(id) => {
        const page = sprintPages.find((entry) => entry === id);
        const href = page && navigation.links[page];
        if (!href) return;
        navigate(href);
        if (presentation === 'drawer') onClose();
        if (page !== navigation.activePage) {
          requestAnimationFrame(() =>
            document.getElementById('sprint-workspace')?.focus({ preventScroll: true }),
          );
        }
      }}
      profile={createSidebarAccount(locale, account, () => {
        if (apiMode && presentation === 'drawer') onClose();
        onProfile();
      })}
      labels={{
        navigation: copy.workspace,
        expand: copy.openNavigation,
        collapse: copy.closeNavigation,
      }}
      footer={
        open ? (
          !apiMode && (
            <div className="sprint-prototype-note">
              <span>
                <SprintIcon />
                {copy.local}
              </span>
              <p>{copy.localDescription}</p>
            </div>
          )
        ) : (
          <Tooltip content={copy.openNavigation} className="sprint-navigation-expand">
            <Button
              variant="ghost"
              surface="glass"
              size="icon"
              aria-label={copy.openNavigation}
              aria-expanded={false}
              onClick={onOpen}
            >
              <SidebarIcon />
            </Button>
          </Tooltip>
        )
      }
    />
  );
  return (
    <div
      className="app-sidebar-slot sprint-navigation-slot"
      data-open={open && presentation === 'inline'}
      inert={presentation === 'drawer'}
      aria-hidden={presentation === 'drawer'}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      {presentation === 'inline' && (
        <>
          {open && (
            <Button
              className="sprint-navigation-close"
              variant="ghost"
              size="icon"
              aria-label={copy.closeNavigation}
              onClick={onClose}
            >
              <XIcon />
            </Button>
          )}
          {sidebar}
        </>
      )}
      <Modal
        open={open && presentation === 'drawer'}
        onClose={() => setClosing(true)}
        title={copy.workspace}
        placement="end"
        classNames={{
          header: 'sprint-navigation-drawer-header',
          body: 'sprint-navigation-drawer-body',
        }}
        surface="glass"
        className={`sprint-navigation-drawer${closing ? ' is-closing' : ''}`}
      >
        <div className="sprint-navigation-drawer-content" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {sidebar}
        </div>
      </Modal>
    </div>
  );
}
