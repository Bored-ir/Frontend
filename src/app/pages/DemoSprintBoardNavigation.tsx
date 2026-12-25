import { useEffect, useState } from 'react';
import { Modal } from '../../shared/ui/overlays/Modal';
import { Tooltip } from '../../shared/ui/overlays/Tooltip';
import {
  navigate,
  parseEntityId,
  sprintPages,
  type SprintPage,
} from '../../shared/hooks/usePathname';
import { createSidebarAccount } from '../../shared/ui/navigation/sidebar-account';
import type { SidebarAccount } from '../../shared/ui/navigation/sidebar-types';
import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import { Button } from '../../shared/ui/primitives/Button';
import { KarBoardMark } from '../../shared/ui/primitives/KarBoardMark';
import { TextInput } from '../../shared/ui/primitives/Input';
import type { DropdownItem } from '../../shared/ui/overlays/DropdownMenu';
import { tr } from '../../shared/config/locale';
import {
  BoardIcon,
  ChartIcon,
  ChecklistIcon,
  ChevronLeftIcon,
  CommentIcon,
  DashboardIcon,
  SprintIcon,
  SidebarIcon,
  XIcon,
} from '../../shared/ui/primitives/icons';
import { boardCopy, sprintPageLabels } from '../../features/boards/lib/board-copy';
import type { BoardLocale } from '../../features/boards/types/board-types';
import type { SprintSidebarSelection } from '../../features/boards/components/SprintBoardNavigation';

export type DemoSprintNavigation = {
  activePage: SprintPage;
  links: Partial<Record<SprintPage, string>>;
  catalogLinks: { home: string; boards: string };
  landingHref: string;
};

const pageIcons: Partial<Record<SprintPage, typeof BoardIcon>> = {
  board: BoardIcon,
  retrospective: CommentIcon,
  burndown: ChartIcon,
  logs: ChecklistIcon,
};

export function DemoSprintBoardNavigation({
  open,
  account,
  locale,
  sprint,
  presentation,
  navigation,
  brandHref,
  onOpen,
  onClose,
  onProfile,
}: {
  open: boolean;
  account: SidebarAccount;
  locale: BoardLocale;
  sprint: SprintSidebarSelection;
  presentation: 'inline' | 'drawer';
  navigation: DemoSprintNavigation;
  brandHref: string;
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
  const [sprintDialog, setSprintDialog] = useState(false);
  const numberFormat = new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en', {
    useGrouping: false,
  });
  const sprintLabel = (number: number) =>
    `${tr(locale, 'Sprint', 'اسپرینت')} ${numberFormat.format(number)}`;
  const selectedLabel =
    sprint.number === undefined
      ? tr(locale, 'Select sprint', 'انتخاب اسپرینت')
      : sprintLabel(sprint.number);
  const currentNumber = sprint.currentNumber ?? 0;
  const currentLabel =
    sprint.number === currentNumber ? ` · ${tr(locale, 'Current sprint', 'اسپرینت جاری')}` : '';
  const recent = sprint.onChange
    ? Array.from({ length: Math.min(currentNumber, 6) }, (_, index) => currentNumber - index)
    : [];
  const options = [...new Set([sprint.number, ...recent])]
    .filter((number) => number !== undefined)
    .sort((a, b) => b - a);
  const sprintItems: DropdownItem[] = options.map((number) => ({
    id: String(number),
    label: sprintLabel(number),
    checked: sprint.number === number,
    onSelect: () => {
      sprint.onChange?.(number);
      if (presentation === 'drawer') onClose();
    },
  }));
  if (sprint.onChange) {
    sprintItems.push({
      id: 'other',
      label: tr(locale, 'Other sprint…', 'اسپرینت دیگر…'),
      onSelect: () => {
        if (presentation === 'drawer') onClose();
        setSprintDialog(true);
      },
    });
  }

  const sidebar = (
    <FloatingSidebar
      className="app-sidebar sprint-sidebar"
      variant="glass"
      collapsed={presentation === 'inline' && !open}
      brand={{ name: 'KarBoard', icon: <KarBoardMark />, href: brandHref }}
      activeId={navigation.activePage}
      groups={[
        {
          id: 'main',
          label: copy.workspace,
          items: [
            {
              id: 'home',
              href: navigation.catalogLinks.home,
              label: tr(locale, 'Home', 'خانه'),
              icon: <DashboardIcon />,
            },
            {
              id: 'boards',
              href: navigation.catalogLinks.boards,
              label: tr(locale, 'My Boards', 'بردهای من'),
              icon: <BoardIcon />,
            },
            ...sprintPages.flatMap((id) => {
              const href = navigation.links[id];
              const Icon = pageIcons[id];
              return href && Icon
                ? [{ id, href, label: sprintPageLabels[locale][id], icon: <Icon /> }]
                : [];
            }),
          ],
        },
        {
          id: 'exit',
          label: tr(locale, 'Leave demo', 'خروج از نمونه'),
          items: [
            {
              id: 'landing',
              href: navigation.landingHref,
              label: tr(locale, 'Landing page', 'صفحهٔ معرفی'),
              icon: <ChevronLeftIcon />,
            },
          ],
        },
      ]}
      onNavigate={(id) => {
        if (id === 'landing') {
          navigate(navigation.landingHref);
          if (presentation === 'drawer') onClose();
          return;
        }
        const catalogHref =
          id === 'home'
            ? navigation.catalogLinks.home
            : id === 'boards'
              ? navigation.catalogLinks.boards
              : undefined;
        const page = sprintPages.find((entry) => entry === id);
        const href = catalogHref ?? (page && navigation.links[page]);
        if (!href) return;
        navigate(href);
        if (presentation === 'drawer') onClose();
        if (page !== navigation.activePage) {
          requestAnimationFrame(() => document.getElementById('sprint-workspace')?.focus());
        }
      }}
      workspace={{
        name: selectedLabel,
        label: sprint.boardName,
        menuLabel: `${tr(locale, 'Select sprint', 'انتخاب اسپرینت')} · ${sprint.boardName} · ${selectedLabel}${currentLabel}`,
        icon: <BoardIcon />,
        items: sprintItems,
      }}
      profile={createSidebarAccount(locale, account, onProfile)}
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
              {copy.local}
            </span>
            <p>{copy.localDescription}</p>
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
      <Modal
        open={sprintDialog}
        onClose={() => setSprintDialog(false)}
        title={tr(locale, 'Select sprint', 'انتخاب اسپرینت')}
        surface="glass"
        size="small"
        footer={
          <Button type="submit" form="demo-sidebar-sprint-form">
            {tr(locale, 'View sprint', 'نمایش اسپرینت')}
          </Button>
        }
      >
        <form
          id="demo-sidebar-sprint-form"
          onSubmit={(event) => {
            event.preventDefault();
            const number = parseEntityId(
              new FormData(event.currentTarget).get('sprint')?.toString(),
            );
            if (number === null) return;
            sprint.onChange?.(number);
            setSprintDialog(false);
          }}
        >
          <TextInput
            label={tr(locale, 'Sprint number', 'شمارهٔ اسپرینت')}
            name="sprint"
            type="number"
            min={1}
            max={Number.MAX_SAFE_INTEGER}
            step={1}
            required
            defaultValue={sprint.number}
            surface="glass"
          />
        </form>
      </Modal>
    </div>
  );
}
