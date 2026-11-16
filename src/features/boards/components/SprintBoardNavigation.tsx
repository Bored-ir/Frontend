import { useEffect, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { navigate } from '../../../shared/hooks/usePathname';
import { FloatingSidebar } from '../../../shared/ui/navigation/FloatingSidebar';
import { Button } from '../../../shared/ui/primitives/Button';
import {
  BoardIcon,
  ChartIcon,
  DashboardIcon,
  SprintIcon,
  SidebarIcon,
  XIcon,
} from '../../../shared/ui/primitives/icons';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

export function SprintBoardNavigation({
  open,
  apiMode = false,
  locale,
  workspace,
  presentation,
  onOpen,
  onClose,
  onProfile,
}: {
  open: boolean;
  apiMode?: boolean;
  locale: BoardLocale;
  workspace: string;
  presentation: 'inline' | 'drawer';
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
      className="sprint-sidebar"
      variant="glass"
      collapsed={presentation === 'inline' && !open}
      brand={{ name: 'KarBoard', icon: <BoardIcon /> }}
      activeId="sprints"
      groups={[
        {
          id: 'main',
          label: copy.workspace,
          items: [
            { id: 'home', label: copy.home, href: '/ui-kit', icon: <DashboardIcon /> },
            {
              id: 'sprints',
              label: copy.sprints,
              href: apiMode
                ? window.location.pathname + window.location.search
                : '/sprint-board?mode=demo',
              icon: <BoardIcon />,
            },
            {
              id: 'roadmap',
              label: copy.roadmap,
              href: '#',
              icon: <ChartIcon />,
              disabled: true,
            },
            {
              id: 'reports',
              label: copy.reports,
              href: '#',
              icon: <ChartIcon />,
              disabled: true,
            },
          ],
        },
      ]}
      onNavigate={(id) => {
        if (id === 'home') navigate('/ui-kit');
      }}
      workspace={{
        name: workspace,
        label: copy.workspace,
        icon: <BoardIcon />,
        items: [
          { id: 'current', label: `${workspace} ✓`, disabled: true },
          {
            id: 'sidebars',
            label: locale === 'fa' ? 'نمایش سایدبارها' : 'Sidebar designs',
            onSelect: () => navigate('/ui-kit-sidebars'),
          },
        ],
      }}
      profile={{
        name: apiMode ? '?' : 'Aria Chen',
        description: apiMode
          ? locale === 'fa'
            ? 'هویت متصل نیست'
            : 'Identity unavailable'
          : locale === 'fa'
            ? 'مهندس ارشد · نمونه'
            : 'Staff Engineer · Sample',
        menuLabel: locale === 'fa' ? 'منوی حساب کاربری' : 'Account menu',
        items: [
          { id: 'profile', label: copy.profile, onSelect: onProfile },
          {
            id: 'settings',
            label: locale === 'fa' ? 'کیت رابط کاربری' : 'UI kit settings',
            onSelect: () => navigate('/ui-kit'),
          },
          {
            id: 'logout',
            label: locale === 'fa' ? 'خروج (بدون اتصال)' : 'Sign out (not connected)',
            disabled: true,
          },
        ],
      }}
      labels={{
        navigation: copy.workspace,
        expand: copy.openNavigation,
        collapse: copy.closeNavigation,
      }}
      footer={
        open ? (
          <div className="sprint-prototype-note">
            <span>
              <SprintIcon />
              {apiMode ? (locale === 'fa' ? 'حالت API' : 'API mode') : copy.local}
            </span>
            <p>
              {apiMode
                ? locale === 'fa'
                  ? 'داده‌های واقعی؛ ذخیرهٔ وظیفه هنوز پشتیبانی نمی‌شود.'
                  : 'Live data. Task writes are unavailable.'
                : copy.localDescription}
            </p>
            <a href="/ui-kit">{locale === 'fa' ? 'مشاهدهٔ کیت' : 'Explore UI kit'} ↗</a>
          </div>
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
      className="sprint-navigation-slot"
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
