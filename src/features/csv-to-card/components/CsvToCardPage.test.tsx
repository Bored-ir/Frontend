import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { CsvToCardPage } from './CsvToCardPage';
import type { ImportedCard } from '../api/csv-to-card-schemas';

const api = vi.hoisted(() => ({
  upload: vi.fn(),
  transfer: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  template: vi.fn(),
}));
const queryMocks = vi.hoisted(() => ({ role: vi.fn(), cards: vi.fn(), lists: vi.fn() }));
const drag = vi.hoisted(() => ({
  onEnd: undefined as undefined | ((event: unknown) => void),
  handleNode: null as HTMLElement | null,
}));
vi.mock('../api/csv-to-card-api', () => ({ csvToCardApi: api }));
vi.mock('../hooks/useCsvToCardQueries', () => ({
  useCsvBoardRole: queryMocks.role,
  useImportedCards: queryMocks.cards,
  csvToCardKeys: { staging: (_scope: string, id: number) => ['csv', id] },
}));
vi.mock('../../boards/hooks/useBoardQueries', () => ({
  useBoardMembers: () => ({ data: [], isSuccess: true }),
  useBoardLists: () => queryMocks.lists(),
  boardKeys: { detail: (_scope: string, id: number) => ['boards', id] },
}));
vi.mock('../../tasks/hooks/useTaskApi', () => ({ useTaskLabels: () => ({ data: [] }) }));
vi.mock('../../../app/layouts/SprintWorkspaceLayout', () => ({
  SprintWorkspaceLayout: ({
    children,
    pageActions,
  }: {
    children: React.ReactNode;
    pageActions?: React.ReactNode;
  }) => (
    <>
      <header>{pageActions}</header>
      {children}
    </>
  ),
}));
vi.mock('@dnd-kit/react', () => ({
  DragDropProvider: ({
    children,
    onDragEnd,
  }: {
    children: React.ReactNode;
    onDragEnd?: (event: unknown) => void;
  }) => {
    if (onDragEnd) drag.onEnd = onDragEnd;
    return children;
  },
  useDroppable: () => ({ ref: () => {}, isDropTarget: false }),
}));
vi.mock('@dnd-kit/react/sortable', () => ({
  isSortable: () => true,
  useSortable: () => ({
    ref: () => {},
    handleRef: (element: HTMLElement | null) => {
      drag.handleNode = element;
    },
    isDragSource: false,
    isDropTarget: false,
  }),
}));

const card: ImportedCard = {
  id: 12,
  board_id: 7,
  title: 'Imported card',
  description: 'Staging only',
  priority: 'high',
  story_point: 3,
  due_date: null,
  label_names: [],
  labels: [],
  checklist_items: [],
  assignees: [],
  position: 0,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
};
const chrome = {
  boardTheme: { preset: 'default' as const },
  account: { name: 'Member' },
  apiMode: true,
  sidebarOpen: true,
  onSidebarOpen: vi.fn(),
  locale: 'en' as const,
  navigation: { activePage: 'csv-to-card' as const, links: {} },
  theme: 'dark' as const,
  profileTheme: 'theme_1' as const,
  title: 'Board',
  sprint: { boardName: 'Board', number: 3 },
  onLocale: vi.fn(),
  onProfile: vi.fn(),
  onTheme: vi.fn(),
};
function mount(
  locale: 'en' | 'fa' = 'en',
  theme: 'light' | 'dark' = 'dark',
  profileTheme: 'theme_1' | 'theme_2' | 'theme_3' = 'theme_1',
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <CsvToCardPage boardId={7} chrome={{ ...chrome, locale, theme, profileTheme }} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}
function mockQueries(imported: ImportedCard[] = [card]) {
  queryMocks.role.mockReturnValue({
    data: { board_id: 7, role: 'owner', can_manage: true },
    isPending: false,
    isSuccess: true,
    isError: false,
    refetch: vi.fn(),
  });
  queryMocks.cards.mockReturnValue({
    data: imported,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  });
  queryMocks.lists.mockReturnValue({ data: { board: {}, lists: [{ id: 3, name: 'Todo' }] } });
}
afterEach(() => {
  vi.clearAllMocks();
  drag.onEnd = undefined;
  drag.handleNode = null;
});

test('upload keeps backend row errors visible and provides the two header actions', async () => {
  mockQueries([]);
  api.upload.mockResolvedValue({
    imported_count: 1,
    error_count: 1,
    skipped_count: 0,
    skipped: [],
    errors: [{ line: 4, field: 'priority', message: 'Priority is invalid.' }],
    imported_cards: [card],
  });
  mount();
  expect(screen.getByRole('button', { name: 'Download Template' })).toHaveClass(
    'board-gradient-button',
    'h-button-md',
    'rounded-control',
    'px-control-px',
  );
  expect(screen.getByRole('button', { name: 'Upload CSV' })).toHaveClass(
    'board-gradient-button',
    'h-button-md',
    'rounded-control',
    'px-control-px',
  );
  expect(
    screen.getByRole('button', { name: 'Download Template' }).querySelector('svg path'),
  ).toHaveAttribute('d', 'M12 5v11M8 12l4 4 4-4M5 19h14');
  expect(
    screen.getByRole('button', { name: 'Upload CSV' }).querySelector('svg path'),
  ).toHaveAttribute('d', 'M12 16V5M8 8l4-4 4 4M5 19h14');
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Upload CSV'), {
    target: { files: [new File(['raw'], 'cards.csv')] },
  });
  expect(await screen.findByText('CSV row errors')).toBeInTheDocument();
  expect(screen.getByText(/Line 4/)).toBeInTheDocument();
  expect(screen.getByText('priority')).toBeInTheDocument();
  expect(screen.getByText('Priority is invalid.')).toBeInTheDocument();
});

test.each(['en', 'fa'] as const)(
  'template download uses the active %s page language',
  async (locale) => {
    mockQueries([]);
    api.template.mockResolvedValue({ blob: new Blob(['template']), contentDisposition: null });
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:template');
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    mount(locale);
    fireEvent.click(
      screen.getByRole('button', { name: locale === 'fa' ? 'دانلود قالب' : 'Download Template' }),
    );
    await waitFor(() => expect(api.template).toHaveBeenCalledWith(locale));
    createObjectUrl.mockRestore();
    anchorClick.mockRestore();
  },
);

test.each(['en', 'fa'] as const)(
  'row validation errors and duplicate skips remain separate and localized in %s',
  async (locale) => {
    mockQueries([]);
    const duplicateReason =
      'A staged card with the same title, description, and labels already exists on the board.';
    api.upload.mockResolvedValue({
      imported_count: 2,
      error_count: 1,
      skipped_count: 1,
      errors: [
        {
          line: 3,
          field: 'priority',
          message: 'Priority must be one of: high, medium, low (or زیاد, متوسط, کم).',
        },
      ],
      skipped: [{ line: 4, title: 'Existing task', reason: duplicateReason }],
      imported_cards: [card, { ...card, id: 24 }],
    });
    mount(locale);
    fireEvent.change(screen.getByLabelText(locale === 'fa' ? 'آپلود CSV' : 'Upload CSV'), {
      target: { files: [new File(['raw'], 'cards.csv')] },
    });

    expect(
      await screen.findByRole('dialog', {
        name: locale === 'fa' ? 'نتیجهٔ ورود فایل CSV' : 'CSV import results',
      }),
    ).toBeInTheDocument();
    const invalidRows = screen.getByRole('region', {
      name: locale === 'fa' ? 'ردیف‌های نامعتبر' : 'Invalid rows',
    });
    const duplicateRows = screen.getByRole('region', {
      name: locale === 'fa' ? 'کارت‌های تکراری ردشده' : 'Skipped duplicate cards',
    });
    expect(invalidRows).toHaveTextContent(locale === 'fa' ? 'خط ۳' : 'Line 3');
    expect(invalidRows).toHaveTextContent(locale === 'fa' ? 'اولویت' : 'priority');
    expect(invalidRows).toHaveTextContent(
      locale === 'fa'
        ? 'اولویت باید یکی از مقادیر زیاد، متوسط یا کم باشد.'
        : 'Priority must be one of:',
    );
    expect(duplicateRows).toHaveTextContent(locale === 'fa' ? 'خط ۴' : 'Line 4');
    expect(duplicateRows).toHaveTextContent('Existing task');
    expect(duplicateRows).toHaveTextContent(
      locale === 'fa'
        ? 'کارت staging با همین عنوان، توضیحات و برچسب‌ها از قبل در این برد وجود دارد.'
        : duplicateReason,
    );
    expect(screen.getByRole('dialog')).toHaveTextContent(
      locale === 'fa'
        ? 'واردشده: ۲ · نامعتبر: ۱ · ردشده به‌دلیل تکراری بودن: ۱'
        : 'Imported: 2 · Invalid: 1 · Skipped as duplicates: 1',
    );
    if (locale === 'fa') expect(screen.getByRole('dialog')).not.toHaveTextContent(duplicateReason);
  },
);

test('Persian users see the guide below the page title and before the transfer tray', () => {
  mockQueries([]);
  const { container } = mount('fa');
  const guidance = screen.getByText('راهنمای تبدیل فایل به کارت');
  const main = container.querySelector('main');
  expect(guidance).toBeVisible();
  expect(main?.children[1]).toContainElement(guidance);
  const notice = guidance.closest('[aria-labelledby]');
  expect(notice?.parentElement).toHaveAttribute('dir', 'rtl');
  expect(notice?.parentElement).toHaveAttribute('lang', 'fa');
  expect(notice?.querySelector('details')).not.toHaveAttribute('open');
  expect(
    screen.getByText(
      'قالب را دانلود کنید، اطلاعات کارها را وارد و فایل را بارگذاری کنید؛ سپس کارت‌های دلخواه را به صف انتقال بکشید و «انتقال» را بزنید.',
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByText('نکاتی برای آماده‌سازی فایل'));
  expect(notice?.querySelector('details')).toHaveAttribute('open');
  expect(notice?.querySelectorAll('li')).toHaveLength(6);
  expect(notice).toHaveTextContent('با این قابلیت می‌توانید به‌جای ساختن تک‌تک کارت‌ها');
  expect(notice).toHaveTextContent('زیاد');
  expect(notice).toHaveTextContent('متوسط');
  expect(notice).toHaveTextContent('کم');
  expect(notice).toHaveTextContent('ستون‌ها و ساختار فایل');
  expect(notice).toHaveTextContent('حداکثر حجم فایل: ۵۰ مگابایت');
  expect(notice).toHaveTextContent('حداکثر تعداد ردیف اطلاعات: ۱۰۰۰ ردیف');
  expect(notice).not.toHaveTextContent('تاریخ سررسید');
  expect(notice?.querySelector('details ul')).not.toHaveClass('grid', 'sm:grid-cols-2');
  expect(notice?.querySelectorAll('details ul')[1]).not.toHaveClass('flex', 'flex-wrap');
  expect(screen.queryByText('How to turn your CSV file into cards')).not.toBeInTheDocument();
  expect(main?.children[2]).toHaveAttribute('aria-label', 'کارت‌های انتخاب‌شده برای انتقال');
});

test('English users see the English guide in LTR layout before the transfer tray', () => {
  mockQueries([]);
  const { container } = mount('en');
  const guidance = screen.getByText('How to turn your CSV file into cards');
  const main = container.querySelector('main');
  const notice = guidance.closest('[aria-labelledby]');

  expect(guidance).toBeVisible();
  expect(main?.children[1]).toContainElement(guidance);
  expect(notice?.parentElement).toHaveAttribute('dir', 'ltr');
  expect(notice?.parentElement).toHaveAttribute('lang', 'en');
  expect(notice).toHaveClass('bg-surface', 'border-border', 'border-s-primary', 'text-text');
  expect(notice).not.toHaveClass('bg-info-soft', 'border-info', 'text-info-foreground');
  expect(guidance).toHaveClass('text-primary');
  expect(notice?.querySelector('details')).not.toHaveAttribute('open');
  expect(
    screen.getByText(
      'Download the template, add your task details, and upload it. Then drag the cards you want to the Transfer tray and click Transfer.',
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByText('A few things to know before uploading'));
  expect(notice?.querySelector('details')).toHaveAttribute('open');
  expect(notice).toHaveTextContent('This feature lets you create multiple cards at once');
  expect(notice).toHaveTextContent(
    'Save the file with the `.csv` extension and use UTF-8 CSV encoding to ensure characters are displayed correctly.',
  );
  expect(notice).toHaveTextContent('Maximum file size: 50 MB');
  expect(notice).toHaveTextContent('Maximum number of data rows: 1,000');
  expect(notice).not.toHaveTextContent('Due date');
  expect(notice?.querySelector('details ul')).not.toHaveClass('grid', 'sm:grid-cols-2');
  expect(notice?.querySelectorAll('details ul')[1]).not.toHaveClass('flex', 'flex-wrap');
  expect(screen.queryByText('راهنمای تبدیل فایل به کارت')).not.toBeInTheDocument();
  expect(main?.children[2]).toHaveAttribute('aria-label', 'Selected cards for transfer');
});

test('file-level upload failures are shown without parsing the selected CSV in the page', async () => {
  mockQueries([]);
  api.upload.mockRejectedValue(new Error('File size must not exceed 50 MB.'));
  mount();
  fireEvent.change(screen.getByLabelText('Upload CSV'), {
    target: { files: [new File(['raw'], 'oversized.csv')] },
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('File size must not exceed 50 MB.');
});

test('a failed atomic transfer leaves the selected staging cards selected', async () => {
  mockQueries();
  api.transfer.mockRejectedValue(new Error('Destination list is unavailable.'));
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Select' }));
  fireEvent.click(screen.getByRole('button', { name: 'Transfer' }));
  fireEvent.click(
    within(await screen.findByRole('dialog'))
      .getAllByRole('button')
      .at(-1)!,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Destination list is unavailable.');
  expect(screen.getByText(/\(1\)/)).toBeInTheDocument();
});

test('successful transfer sends selected IDs and clears the selection tray', async () => {
  mockQueries();
  api.transfer.mockResolvedValue({ transferred_count: 1, cards: [] });
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Select' }));
  fireEvent.click(screen.getByRole('button', { name: 'Transfer' }));
  fireEvent.click(
    within(await screen.findByRole('dialog'))
      .getAllByRole('button')
      .at(-1)!,
  );
  await waitFor(() => expect(api.transfer).toHaveBeenCalledWith(7, [12], 3));
  expect(screen.getByText('(0)')).toBeInTheDocument();
});

test('dragging moves a staging card into the tray once and removing it restores backend order', () => {
  const second = { ...card, id: 13, title: 'Second staging card', position: 1 };
  mockQueries([card, second]);
  const { container } = mount();
  const drop = {
    canceled: false,
    operation: {
      source: { data: { importedCardId: 12 } },
      target: { type: 'selection-tray' },
    },
  };
  act(() => {
    drag.onEnd?.(drop);
    drag.onEnd?.(drop);
  });
  expect(screen.getByText('(1)')).toBeInTheDocument();
  expect(screen.getByLabelText('Horizontally scrollable selection tray')).toHaveClass(
    'flex-nowrap',
    'overflow-x-auto',
  );
  expect(
    container.querySelector('[aria-label="All imported staging cards"] .grid')?.className,
  ).toContain('grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]');
  const lower = screen.getByRole('region', { name: 'All imported staging cards' });
  expect(within(lower).queryByLabelText('Imported card: Imported card')).not.toBeInTheDocument();
  expect(within(lower).getByLabelText('Imported card: Second staging card')).toBeInTheDocument();
  const tray = screen.getByLabelText('Horizontally scrollable selection tray');
  const selectedCard = within(tray).getByLabelText('Imported card: Imported card');
  expect(
    within(selectedCard)
      .getAllByRole('button')
      .map((button) => button.textContent),
  ).toEqual(['Unselect', 'Edit', 'Delete']);
  expect(api.patch).not.toHaveBeenCalled();
  expect(api.remove).not.toHaveBeenCalled();
  expect(api.transfer).not.toHaveBeenCalled();
  fireEvent.click(within(selectedCard).getByRole('button', { name: 'Unselect' }));
  expect(screen.getByText('(0)')).toBeInTheDocument();
  expect(screen.getByText('Drag cards from below into this row.')).toBeInTheDocument();
  expect(within(lower).getByLabelText('Imported card: Imported card')).toBeInTheDocument();
  expect(
    within(lower)
      .getAllByLabelText(/^Imported card:/)
      .map((element) => element.getAttribute('aria-label')),
  ).toEqual(['Imported card: Imported card', 'Imported card: Second staging card']);
});

test('selecting hides the card below and removing it restores its backend order without a request', () => {
  const second = { ...card, id: 13, title: 'Second staging card', position: 1 };
  mockQueries([card, second]);
  mount();
  const lower = screen.getByRole('region', { name: 'All imported staging cards' });
  const firstSelect = within(lower).getAllByRole('button', { name: 'Select' })[0];
  if (!firstSelect) throw new Error('Expected the first staging card Select button.');
  fireEvent.click(firstSelect);
  const tray = screen.getByLabelText('Horizontally scrollable selection tray');
  expect(within(tray).getByLabelText('Imported card: Imported card')).toBeInTheDocument();
  expect(within(lower).queryByLabelText('Imported card: Imported card')).not.toBeInTheDocument();
  expect(within(lower).getByLabelText('Imported card: Second staging card')).toBeInTheDocument();

  fireEvent.click(within(tray).getByRole('button', { name: 'Unselect' }));
  expect(
    within(lower)
      .getAllByLabelText(/^Imported card:/)
      .map((element) => element.getAttribute('aria-label')),
  ).toEqual(['Imported card: Imported card', 'Imported card: Second staging card']);
  expect(api.transfer).not.toHaveBeenCalled();
});

test('Persian selected cards expose a localized unselect action that deselects the card', () => {
  mockQueries();
  mount('fa');
  fireEvent.click(screen.getByRole('button', { name: 'انتخاب' }));
  const tray = screen.getByLabelText('ناحیهٔ انتخاب افقی');
  fireEvent.click(within(tray).getByRole('button', { name: 'لغو انتخاب' }));
  expect(screen.getByText('(0)')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'انتخاب' })).toBeInTheDocument();
});

test('direct navigation denies a member without management permission and skips staging data', () => {
  queryMocks.role.mockReturnValue({
    data: { board_id: 7, role: 'member', can_manage: false },
    isPending: false,
    isSuccess: true,
    isError: false,
    refetch: vi.fn(),
  });
  queryMocks.cards.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  });
  queryMocks.lists.mockReturnValue({ data: undefined });
  mount();
  expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  expect(queryMocks.cards).toHaveBeenCalledWith(7, false);
});

test('editing and deleting use staging mutations', async () => {
  mockQueries();
  api.patch.mockResolvedValue({ ...card, title: 'Updated staging card' });
  api.remove.mockResolvedValue(undefined);
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), {
    target: { value: 'Updated staging card' },
  });
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(api.patch).toHaveBeenCalledWith(12, { title: 'Updated staging card' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(api.remove).toHaveBeenCalledWith(12));
});

test('staging card surface is the drag handle and its three actions stay independent', () => {
  mockQueries();
  mount();
  const cardElement = screen.getByLabelText('Imported card: Imported card');
  expect(drag.handleNode).toBe(cardElement);
  expect(
    within(cardElement)
      .getAllByRole('button')
      .map((button) => button.textContent),
  ).toEqual(['Select', 'Edit', 'Delete']);
  expect(within(cardElement).queryByText(/Checklist items/i)).not.toBeInTheDocument();
  expect(within(cardElement).queryByText(/Staging card/i)).not.toBeInTheDocument();
  expect(within(cardElement).queryByText('Staging')).not.toBeInTheDocument();
  expect(within(cardElement).getByText('Stage-12')).toBeInTheDocument();
  const priorityChip = cardElement.querySelector('[data-priority="high"]');
  expect(priorityChip).toHaveClass('bg-danger-soft', 'text-danger-foreground');
  expect(priorityChip?.firstElementChild).toHaveClass('bg-danger');

  const rootPointerDown = vi.fn();
  cardElement.addEventListener('pointerdown', rootPointerDown);
  fireEvent.pointerDown(within(cardElement).getByRole('button', { name: 'Edit' }));
  expect(rootPointerDown).not.toHaveBeenCalled();
});

test('staging identifiers use backend IDs and stay LTR inside a Persian card', () => {
  mockQueries([{ ...card, id: 24, position: 0 }]);
  mount('fa');
  const cardElement = screen.getByLabelText('کارت واردشده: Imported card');
  const identifier = within(cardElement).getByText('Stage-24');
  expect(identifier).toHaveAttribute('dir', 'ltr');
  expect(identifier).toBeInTheDocument();
  expect(screen.queryByText('Stage-0')).not.toBeInTheDocument();
});

test('priority colors use the fixed low green, medium yellow and high red mapping', () => {
  const priorityCases = [
    {
      priority: 'low',
      chip: 'bg-success-soft',
      text: 'text-success-foreground',
      dot: 'bg-success',
    },
    {
      priority: 'medium',
      chip: 'bg-warning-soft',
      text: 'text-warning-foreground',
      dot: 'bg-warning',
    },
    { priority: 'high', chip: 'bg-danger-soft', text: 'text-danger-foreground', dot: 'bg-danger' },
  ] as const;
  for (const theme of ['light', 'dark'] as const) {
    for (const profileTheme of ['theme_1', 'theme_2', 'theme_3'] as const) {
      for (const { priority, chip, text, dot } of priorityCases) {
        const id = priority === 'low' ? 24 : priority === 'medium' ? 25 : 26;
        mockQueries([{ ...card, id, priority }]);
        const { unmount } = mount('en', theme, profileTheme);
        const priorityChip = screen.getByText(
          priority === 'low' ? 'Low' : priority === 'medium' ? 'Medium' : 'High',
        );
        expect(priorityChip).toHaveAttribute('data-priority', priority);
        expect(priorityChip).toHaveClass(chip, text);
        expect(priorityChip.firstElementChild).toHaveClass(dot);
        expect(screen.getByText(`Stage-${id}`)).toBeInTheDocument();
        unmount();
      }
    }
  }
});
