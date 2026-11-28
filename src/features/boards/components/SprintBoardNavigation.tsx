import { useEffect, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import {
  navigate,
  parseEntityId,
  sprintPages,
  type SprintPage,
} from '../../../shared/hooks/usePathname';
import { FloatingSidebar } from '../../../shared/ui/navigation/FloatingSidebar';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput } from '../../../shared/ui/primitives/Input';
import type { DropdownItem } from '../../../shared/ui/overlays/DropdownMenu';
import { tr } from '../../../shared/config/locale';
import {
  BoardIcon,
  ChartIcon,
  ChecklistIcon,
  CommentIcon,
  SprintIcon,
  SidebarIcon,
  XIcon,
} from '../../../shared/ui/primitives/icons';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale, BoardAccount } from '../types/board-types';

export type SprintNavigation = {
  activePage: SprintPage;
  links: Partial<Record<SprintPage, string>>;
};

export type SprintSidebarSelection = {
  boardName: string;
  number: number | undefined;
  currentNumber?: number | undefined;
  onChange?: ((number: number) => void) | undefined;
};

const pageLabels = {
  en: {
    board: 'Sprint Board',
    retrospective: 'Retrospective',
    burndown: 'Burndown Chart',
    logs: 'Activity Logs',
  },
  fa: {
    board: 'برد اسپرینت',
    retrospective: 'بازنگری اسپرینت',
    burndown: 'نمودار فرسایش',
    logs: 'گزارش فعالیت‌ها',
  },
};
const pageIcons = {
  board: BoardIcon,
  retrospective: CommentIcon,
  burndown: ChartIcon,
  logs: ChecklistIcon,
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
  account?: BoardAccount | undefined;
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
      className="sprint-sidebar"
      variant="glass"
      collapsed={presentation === 'inline' && !open}
      brand={{ name: 'KarBoard', icon: <BoardIcon />, href: '/home' }}
      activeId={navigation.activePage}
      groups={[
        {
          id: 'main',
          label: copy.workspace,
          items: sprintPages.flatMap((id) => {
            const href = navigation.links[id];
            const Icon = pageIcons[id];
            return href ? [{ id, href, label: pageLabels[locale][id], icon: <Icon /> }] : [];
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
          requestAnimationFrame(() => document.getElementById('sprint-workspace')?.focus());
        }
      }}
      workspace={{
        name: selectedLabel,
        label: sprint.boardName,
        menuLabel: `${tr(locale, 'Select sprint', 'انتخاب اسپرینت')} · ${sprint.boardName} · ${selectedLabel}`,
        icon: <BoardIcon />,
        items: sprintItems,
      }}
      profile={{
        name: account?.name ?? 'Aria Chen',
        description:
          account?.description ??
          (locale === 'fa' ? 'مهندس ارشد · نمونه' : 'Staff Engineer · Sample'),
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
            label: locale === 'fa' ? 'خروج' : 'Sign out',
            disabled: !account || account.loggingOut,
            ...(account ? { onSelect: account.onLogout } : {}),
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
          !apiMode && (
            <div className="sprint-prototype-note">
              <span>
                <SprintIcon />
                {copy.local}
              </span>
              <p>{copy.localDescription}</p>
              <a href="/ui-kit">{locale === 'fa' ? 'مشاهدهٔ کیت' : 'Explore UI kit'} ↗</a>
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
      <Modal
        open={sprintDialog}
        onClose={() => setSprintDialog(false)}
        title={tr(locale, 'Select sprint', 'انتخاب اسپرینت')}
        surface="glass"
        size="small"
        footer={
          <Button type="submit" form="sidebar-sprint-form">
            {tr(locale, 'View sprint', 'نمایش اسپرینت')}
          </Button>
        }
      >
        <form
          id="sidebar-sprint-form"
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
