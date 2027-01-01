import { useCallback, useId, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react';
import { useDroppable } from '@dnd-kit/react';
import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import { Button } from '../../../shared/ui/primitives/Button';
import { DownloadIcon, CalendarIcon, UploadIcon } from '../../../shared/ui/primitives/icons';
import { taskPriorityConfig, type TaskPriority } from '../../../shared/lib/task-priority';
import {
  SprintWorkspaceLayout,
  type SprintWorkspaceChrome,
} from '../../../app/layouts/SprintWorkspaceLayout';
import { boardKeys, useBoardLists } from '../../boards/hooks/useBoardQueries';
import { useTaskLabels } from '../../tasks/hooks/useTaskApi';
import { useBoardMembers } from '../../boards/hooks/useBoardQueries';
import { ApiError } from '../../../shared/api/http';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { useApiSession } from '../../../shared/api/session';
import { EditImportedCardModal } from './EditImportedCardModal';
import { ImportErrorsModal } from './ImportErrorsModal';
import { TransferImportedCardsModal } from './TransferImportedCardsModal';
import { csvToCardApi } from '../api/csv-to-card-api';
import type { ImportedCard, ImportedCardPatch, ImportResult } from '../api/csv-to-card-schemas';
import { useCsvBoardRole, useImportedCards, csvToCardKeys } from '../hooks/useCsvToCardQueries';
import { csvToCardCopy, localizedImportError } from '../lib/copy';

function downloadName(value: string | null) {
  const encoded = value?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plain = value?.match(/filename="?([^";]+)"?/i)?.[1];
  let name = encoded
    ? (() => {
        try {
          return decodeURIComponent(encoded);
        } catch {
          return encoded;
        }
      })()
    : plain;
  name = name?.split(/[\\/]/).at(-1)?.trim();
  return name || 'template.csv';
}

function stagingLabelNames(cards: ImportedCard[]) {
  const names = new Map<string, string>();
  for (const card of cards) {
    for (const name of [...card.label_names, ...card.labels.map((label) => label.name)]) {
      const trimmed = name.trim();
      if (trimmed) names.set(trimmed.toLocaleLowerCase(), trimmed);
    }
  }
  return [...names.values()];
}

const priorityAppearance: Partial<Record<TaskPriority, { chip: string; dot: string }>> = {
  high: { chip: 'bg-danger-soft text-danger-foreground', dot: 'bg-danger' },
  medium: { chip: 'bg-warning-soft text-warning-foreground', dot: 'bg-warning' },
  low: { chip: 'bg-success-soft text-success-foreground', dot: 'bg-success' },
};

function CsvPreparationGuide({ locale }: { locale: 'en' | 'fa' }) {
  const fa = locale === 'fa';
  const titleId = useId();

  return (
    <div dir={fa ? 'rtl' : 'ltr'} lang={fa ? 'fa' : 'en'}>
      <section
        aria-labelledby={titleId}
        className="space-y-2 rounded-control border border-border border-s-4 border-s-primary bg-surface p-4 text-text"
      >
        <h2 id={titleId} className="font-semibold text-primary">
          {fa ? 'راهنمای تبدیل فایل به کارت' : 'How to turn your CSV file into cards'}
        </h2>
        <div className="space-y-1.5 text-xs leading-4 sm:space-y-2 sm:text-sm sm:leading-5">
          <p>
            {fa
              ? 'با این قابلیت می‌توانید به‌جای ساختن تک‌تک کارت‌ها، اطلاعات چند کار را یک‌جا از طریق یک فایل وارد کنید.'
              : 'This feature lets you create multiple cards at once by importing a file, instead of creating each card manually.'}
          </p>
          <p>
            {fa
              ? 'قالب را دانلود کنید، اطلاعات کارها را وارد و فایل را بارگذاری کنید؛ سپس کارت‌های دلخواه را به صف انتقال بکشید و «انتقال» را بزنید.'
              : 'Download the template, add your task details, and upload it. Then drag the cards you want to the Transfer tray and click Transfer.'}
          </p>
          <details>
            <summary className="cursor-pointer font-medium underline decoration-dotted underline-offset-2">
              {fa ? 'نکاتی برای آماده‌سازی فایل' : 'A few things to know before uploading'}
            </summary>
            <div className="mt-2 space-y-2">
              <p>
                {fa
                  ? 'ابتدا قالب نمونه را دانلود کنید، اطلاعات کارهای خود را در آن وارد کنید و سپس فایل را بارگذاری کنید. کارت‌های واردشده در بخش «کارت‌های واردشده» نمایش داده می‌شوند. می‌توانید کارت‌های موردنظرتان را به «صف انتقال» بکشید و با انتخاب دکمه «انتقال»، آن‌ها را به برد خود اضافه کنید.'
                  : 'First, download the sample template, fill it in with your task details, and upload the completed file. Your imported cards will appear in the Imported cards section. Drag the cards you want to add into the Transfer tray, then click Transfer to add them to your board.'}
              </p>
              <ul className="list-disc space-y-1 ps-5">
                <li>
                  {fa ? (
                    <>
                      فایل باید با پسوند .csv باشد و با فرمت CSV UTF-8 ذخیره شود تا حروف درست نمایش
                      داده شوند. (در Excel هنگام ذخیره، گزینه‌ی «CSV UTF-8 (Comma delimited)» را
                      انتخاب کنید.)
                    </>
                  ) : (
                    'Save the file with the `.csv` extension and use UTF-8 CSV encoding to ensure characters are displayed correctly. In Excel, select `CSV UTF-8 (Comma delimited)` when saving the file.'
                  )}
                </li>
                <li>
                  {fa ? (
                    <>
                      ستون <code dir="ltr">Title</code> برای عنوان کار الزامی است؛ سایر ستون‌ها
                      اختیاری هستند.
                    </>
                  ) : (
                    <>
                      The <code dir="ltr">Title</code> column is required because every card needs a
                      title. All other columns are optional.
                    </>
                  )}
                </li>
                <li>
                  {fa ? (
                    <>
                      اولویت هر کار را با یکی از مقادیر «زیاد»، «متوسط» یا «کم» مشخص کنید. اگر این
                      قسمت خالی باشد، اولویت متوسط در نظر گرفته می‌شود.
                    </>
                  ) : (
                    <>
                      Use <code dir="ltr">high</code>, <code dir="ltr">medium</code>, or{' '}
                      <code dir="ltr">low</code> to set a task&apos;s priority. If left blank, the
                      priority will be set to Medium.
                    </>
                  )}
                </li>
                <li>
                  {fa ? (
                    <>
                      اگر یک کار چند برچسب دارد، آن‌ها را با <code dir="ltr">;</code> از هم جدا
                      کنید. برای جدا کردن موارد چک‌لیست نیز از <code dir="ltr">|</code> استفاده
                      کنید.
                    </>
                  ) : (
                    <>
                      If a task has multiple labels, separate them with <code dir="ltr">;</code>.
                      Separate checklist items with <code dir="ltr">|</code>.
                    </>
                  )}
                </li>
              </ul>
              <div>
                <p className="font-medium">{fa ? 'محدودیت‌های فایل:' : 'File limits:'}</p>
                <ul className="mt-1 list-disc space-y-1 ps-5">
                  <li className="list-disc">
                    {fa ? 'حداکثر حجم فایل: ۵۰ مگابایت' : 'Maximum file size: 50 MB'}
                  </li>
                  <li>
                    {fa
                      ? 'حداکثر تعداد ردیف اطلاعات: ۱۰۰۰ ردیف'
                      : 'Maximum number of data rows: 1,000'}
                  </li>
                </ul>
              </div>
              <p>
                <span className="font-semibold">{fa ? 'توصیه:' : 'Tip:'}</span>{' '}
                {fa
                  ? 'برای جلوگیری از اشتباه در نام ستون‌ها و ساختار فایل، بهتر است از قالب نمونه‌ای که در بالای صفحه قابل دانلود است استفاده کنید.'
                  : 'We recommend downloading the sample template from the top of this page to make sure your file has the correct column names and structure.'}
              </p>
            </div>
          </details>
        </div>
      </section>
    </div>
  );
}

function StagingCard({
  card,
  index,
  selected,
  locale,
  onSelect,
  onEdit,
  onDelete,
}: {
  card: ImportedCard;
  index: number;
  selected: boolean;
  locale: 'en' | 'fa';
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({
    id: `imported-card:${card.id}`,
    index,
    type: 'imported-card',
    accept: 'imported-card',
    group: 'imported-cards',
    data: { importedCardId: card.id, title: card.title },
    plugins: [SortableKeyboardPlugin],
  });
  const cardRef = useCallback(
    (element: HTMLDivElement | null) => {
      ref(element);
      handleRef(element);
    },
    [handleRef, ref],
  );
  const priority = taskPriorityConfig[card.priority];
  const dueDate = card.due_date
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(card.due_date))
    : locale === 'fa'
      ? 'بدون تاریخ'
      : 'No due date';
  return (
    <div
      ref={cardRef}
      data-selected={selected || undefined}
      data-drag-source={isDragSource || undefined}
      data-drop-target={isDropTarget || undefined}
      tabIndex={0}
      aria-label={locale === 'fa' ? `کارت واردشده: ${card.title}` : `Imported card: ${card.title}`}
      onPointerDownCapture={(event) => {
        if ((event.target as HTMLElement).closest('button')) event.stopPropagation();
      }}
      onKeyDownCapture={(event) => {
        if ((event.target as HTMLElement).closest('button')) event.stopPropagation();
      }}
      className="w-full min-w-0 max-w-task-card space-y-2 rounded-card border border-border bg-surface p-card shadow-sm focus-visible:outline-none focus-visible:shadow-focus"
    >
      <div className="flex min-w-0 items-start gap-2">
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
        <h3
          className="min-w-0 flex-1 wrap-break-word text-sm font-semibold leading-5 text-text"
          dir="auto"
        >
          {card.title}
        </h3>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span
          data-priority={card.priority}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${priorityAppearance[card.priority]?.chip ?? priority.className}`}
        >
          <span
            className={`size-1.5 rounded-full ${priorityAppearance[card.priority]?.dot ?? priority.dotClass}`}
            aria-hidden="true"
          />
          {locale === 'fa' ? priority.fa : priority.en}
        </span>
        <span className="text-xs text-text-muted">
          <bdi dir="ltr">Stage-{card.id}</bdi>
        </span>
      </div>
      <div className="flex min-w-0 flex-wrap gap-1.5">
        {card.label_names.map((label, index) => (
          <span
            key={`${label}-${index}`}
            className="max-w-full wrap-break-word rounded-full bg-info-soft px-2 py-0.5 text-[0.7rem] font-medium text-info-foreground"
          >
            {label}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-text-muted">
        <span className="inline-flex min-w-0 items-center gap-1.5 wrap-break-word">
          <CalendarIcon className="size-3.5" />
          {dueDate}
        </span>
        <span>
          {locale === 'fa' ? 'امتیاز' : 'Points'}: {card.story_point ?? '—'}
        </span>
      </div>
      <div className="flex items-center gap-2 pt-1 [&>button]:min-w-0 [&>button]:flex-1">
        <Button size="sm" variant="outline" aria-pressed={selected} onClick={onSelect}>
          {selected
            ? locale === 'fa'
              ? 'لغو انتخاب'
              : 'Unselect'
            : locale === 'fa'
              ? 'انتخاب'
              : 'Select'}
        </Button>
        <Button size="sm" variant="outline" onClick={onEdit}>
          {locale === 'fa' ? 'ویرایش' : 'Edit'}
        </Button>
        <Button size="sm" variant="outline" onClick={onDelete}>
          {locale === 'fa' ? 'حذف' : 'Delete'}
        </Button>
      </div>
    </div>
  );
}

export function CsvToCardPage({
  boardId,
  chrome,
}: {
  boardId: number;
  chrome: SprintWorkspaceChrome;
}) {
  const role = useCsvBoardRole(boardId);
  const canManage = role.data?.can_manage === true;
  const cards = useImportedCards(boardId, canManage);
  const labels = useTaskLabels(boardId, canManage);
  const members = useBoardMembers(boardId, canManage);
  const [selected, setSelected] = useState<number[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [fileError, setFileError] = useState('');
  const [editing, setEditing] = useState<ImportedCard | null>(null);
  const [editError, setEditError] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferError, setTransferError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const session = useApiSession();
  const toast = useToast();
  const listQuery = useBoardLists(boardId, {}, transferOpen && canManage);
  const refreshStaging = () =>
    client.invalidateQueries({ queryKey: csvToCardKeys.staging(session.scope, boardId) });

  const upload = useMutation({
    mutationFn: (file: File) => csvToCardApi.upload(boardId, file),
    onSuccess: async (result) => {
      setFileError('');
      setImportResult(result.error_count > 0 || result.skipped_count > 0 ? result : null);
      await refreshStaging();
      if (result.imported_count > 0)
        toast.push({
          title: `Imported ${result.imported_count} card${result.imported_count === 1 ? '' : 's'}.`,
          tone: 'success',
        });
    },
    onError: (error) =>
      setFileError(
        localizedImportError(
          error instanceof Error ? error.message : 'CSV upload failed.',
          chrome.locale,
        ),
      ),
  });
  const edit = useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: ImportedCardPatch }) =>
      csvToCardApi.patch(id, changes),
    onSuccess: async () => {
      setEditing(null);
      setEditError('');
      await refreshStaging();
    },
    onError: (error) =>
      setEditError(error instanceof Error ? error.message : 'Could not save the staging card.'),
  });
  const remove = useMutation({
    mutationFn: (id: number) => csvToCardApi.remove(id),
    onSuccess: async (_result, id) => {
      setSelected((current) => current.filter((item) => item !== id));
      await refreshStaging();
    },
    onError: (error) =>
      toast.push({
        title: error instanceof Error ? error.message : 'Could not delete the staging card.',
        tone: 'error',
      }),
  });
  const transfer = useMutation({
    mutationFn: (boardListId: number) => csvToCardApi.transfer(boardId, selected, boardListId),
    onSuccess: async (result) => {
      setTransferOpen(false);
      setSelected([]);
      setTransferError('');
      await Promise.all([
        refreshStaging(),
        client.invalidateQueries({ queryKey: boardKeys.detail(session.scope, boardId) }),
      ]);
      toast.push({
        title: `Transferred ${result.transferred_count} card${result.transferred_count === 1 ? '' : 's'}.`,
        tone: 'success',
      });
    },
    onError: (error) =>
      setTransferError(error instanceof Error ? error.message : 'Transfer failed.'),
  });
  async function downloadTemplate() {
    try {
      const file = await csvToCardApi.template(chrome.locale);
      const url = URL.createObjectURL(file.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = downloadName(file.contentDisposition);
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.push({
        title: error instanceof Error ? error.message : 'Template download failed.',
        tone: 'error',
      });
    }
  }
  function handleDragEnd(event: DragEndEvent) {
    const { source, target } = event.operation;
    if (
      event.canceled ||
      !source ||
      !target ||
      target.type !== 'selection-tray' ||
      !isSortable(source)
    )
      return;
    const id = Number(source.data.importedCardId);
    if (Number.isSafeInteger(id) && id > 0)
      setSelected((current) => (current.includes(id) ? current : [...current, id]));
  }
  const actions = (
    <div className="sprint-csv-actions">
      <Button
        variant="primary"
        className="board-gradient-button"
        aria-label={csvToCardCopy[chrome.locale].downloadTemplate}
        leadingIcon={<DownloadIcon />}
        onClick={() => void downloadTemplate()}
      >
        {csvToCardCopy[chrome.locale].downloadTemplate}
      </Button>
      <Button
        variant="primary"
        className="board-gradient-button"
        aria-label={csvToCardCopy[chrome.locale].upload}
        leadingIcon={<UploadIcon />}
        loading={upload.isPending}
        onClick={() => fileInput.current?.click()}
      >
        {csvToCardCopy[chrome.locale].upload}
      </Button>
      <input
        ref={fileInput}
        className="sr-only"
        type="file"
        accept=".csv,text/csv"
        aria-label={csvToCardCopy[chrome.locale].upload}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) {
            setFileError('');
            setImportResult(null);
            upload.mutate(file);
          }
        }}
      />
    </div>
  );
  const locale = chrome.locale;
  const fa = locale === 'fa';
  const selectedCards = (cards.data ?? []).filter((card) => selected.includes(card.id));
  const availableCards = (cards.data ?? []).filter((card) => !selected.includes(card.id));

  if (role.isPending)
    return (
      <SprintWorkspaceLayout {...chrome}>
        <p role="status" className="p-6">
          {fa ? 'در حال بررسی دسترسی…' : 'Checking access…'}
        </p>
      </SprintWorkspaceLayout>
    );
  const denied =
    (role.error instanceof ApiError && role.error.status === 403) || (role.isSuccess && !canManage);
  if (denied || role.isError)
    return (
      <SprintWorkspaceLayout {...chrome}>
        <section className="mx-auto max-w-xl p-8" role={denied ? 'status' : undefined}>
          <h1 className="text-xl font-semibold">
            {denied
              ? fa
                ? 'دسترسی ندارید'
                : 'Access denied'
              : fa
                ? 'خطای دسترسی'
                : 'Unable to check access'}
          </h1>
          <p className="mt-2 text-text-muted">
            {role.error instanceof Error
              ? role.error.message
              : fa
                ? 'فقط مدیران برد می‌توانند کارت وارد کنند.'
                : 'Only board owners and admins can manage CSV imports.'}
          </p>
          <Button className="mt-4" variant="outline" onClick={() => void role.refetch()}>
            {fa ? 'تلاش دوباره' : 'Retry'}
          </Button>
        </section>
      </SprintWorkspaceLayout>
    );

  return (
    <SprintWorkspaceLayout {...chrome} pageActions={actions}>
      <DragDropProvider onDragEnd={handleDragEnd}>
        <main
          className="mx-auto w-full max-w-[100rem] space-y-5 px-4 py-5 sm:px-6"
          aria-label={fa ? 'تبدیل CSV به کارت' : 'CSV to Card'}
        >
          <h1 className="text-xl font-semibold">{fa ? 'تبدیل CSV به کارت' : 'CSV to Card'}</h1>
          <CsvPreparationGuide locale={locale} />
          {fileError && (
            <p role="alert" className="rounded-control border border-danger p-3 text-sm">
              {fileError}
            </p>
          )}
          <section
            aria-label={fa ? 'کارت‌های انتخاب‌شده برای انتقال' : 'Selected cards for transfer'}
            className="rounded-card border border-border bg-surface/60 p-3"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">
                {fa ? 'انتقال به برد' : 'Transfer tray'}{' '}
                <span className="text-text-muted">({selected.length})</span>
              </h2>
              <Button
                disabled={!selected.length || transfer.isPending}
                onClick={() => {
                  setTransferError('');
                  setTransferOpen(true);
                }}
              >
                {fa ? 'انتقال' : 'Transfer'}
              </Button>
            </div>
            <SelectionTray
              cards={selectedCards}
              onSelect={(id) => setSelected((current) => current.filter((entry) => entry !== id))}
              onEdit={(card) => {
                setEditError('');
                setEditing(card);
              }}
              onDelete={(id) => remove.mutate(id)}
              locale={locale}
            />
          </section>
          <section aria-label={fa ? 'همهٔ کارت‌های واردشده' : 'All imported staging cards'}>
            <h2 className="mb-3 font-semibold">{fa ? 'کارت‌های واردشده' : 'Imported cards'}</h2>
            {cards.isPending ? (
              <p role="status">{fa ? 'در حال بارگذاری…' : 'Loading staging cards…'}</p>
            ) : cards.isError ? (
              <div role="alert">
                <p>{cards.error.message}</p>
                <Button variant="outline" onClick={() => void cards.refetch()}>
                  {fa ? 'تلاش دوباره' : 'Retry'}
                </Button>
              </div>
            ) : cards.data.length === 0 ? (
              <p className="rounded-card border border-dashed border-border p-6 text-center text-text-muted">
                {fa ? 'هنوز کارتی وارد نشده است.' : 'No imported cards yet.'}
              </p>
            ) : availableCards.length === 0 ? (
              <p className="rounded-card border border-dashed border-border p-6 text-center text-text-muted">
                {fa ? 'همهٔ کارت‌ها انتخاب شده‌اند.' : 'All imported cards are selected.'}
              </p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3">
                {cards.data.map((card, index) =>
                  selected.includes(card.id) ? null : (
                    <StagingCard
                      key={card.id}
                      card={card}
                      index={index}
                      selected={false}
                      locale={locale}
                      onSelect={() => setSelected((current) => [...current, card.id])}
                      onEdit={() => {
                        setEditError('');
                        setEditing(card);
                      }}
                      onDelete={() => remove.mutate(card.id)}
                    />
                  ),
                )}
              </div>
            )}
          </section>
        </main>
        <EditImportedCardModal
          card={editing}
          labels={labels.data ?? []}
          stagingLabels={stagingLabelNames(cards.data ?? [])}
          members={members.data ?? []}
          memberStatus={members.isPending ? 'loading' : members.isError ? 'error' : 'ready'}
          onRetryMembers={() => void members.refetch()}
          locale={locale}
          busy={edit.isPending}
          error={editError}
          onClose={() => setEditing(null)}
          onSave={(changes) => editing && edit.mutate({ id: editing.id, changes })}
        />
        {importResult && (
          <ImportErrorsModal
            errors={importResult.errors}
            skipped={importResult.skipped}
            importedCount={importResult.imported_count}
            invalidCount={importResult.error_count}
            skippedCount={importResult.skipped_count}
            onClose={() => setImportResult(null)}
            locale={locale}
          />
        )}
        <TransferImportedCardsModal
          open={transferOpen}
          onClose={() => {
            if (!transfer.isPending) setTransferOpen(false);
          }}
          lists={listQuery.data}
          selected={selected}
          busy={transfer.isPending}
          error={transferError || (listQuery.error instanceof Error ? listQuery.error.message : '')}
          locale={locale}
          onTransfer={(id) => transfer.mutate(id)}
        />
      </DragDropProvider>
    </SprintWorkspaceLayout>
  );
}

function SelectionTray({
  cards,
  onSelect,
  onEdit,
  onDelete,
  locale,
}: {
  cards: ImportedCard[];
  onSelect: (id: number) => void;
  onEdit: (card: ImportedCard) => void;
  onDelete: (id: number) => void;
  locale: 'en' | 'fa';
}) {
  const { ref, isDropTarget } = useDroppable({
    id: 'csv-selection-tray',
    type: 'selection-tray',
    accept: 'imported-card',
  });
  return (
    <div
      ref={ref}
      data-drop-target={isDropTarget || undefined}
      className={`flex min-h-32 flex-nowrap gap-3 overflow-x-auto overscroll-x-contain pb-2 transition-colors ${isDropTarget ? 'rounded-control bg-primary/10 ring-2 ring-primary/50' : ''}`}
      tabIndex={0}
      aria-label={locale === 'fa' ? 'ناحیهٔ انتخاب افقی' : 'Horizontally scrollable selection tray'}
    >
      {cards.length ? (
        cards.map((card, index) => (
          <div className="w-56 shrink-0" key={card.id}>
            <StagingCard
              card={card}
              index={index}
              selected
              locale={locale}
              onSelect={() => onSelect(card.id)}
              onEdit={() => onEdit(card)}
              onDelete={() => onDelete(card.id)}
            />
          </div>
        ))
      ) : (
        <p className="my-auto min-w-56 text-sm text-text-muted">
          {locale === 'fa'
            ? 'کارت‌ها را برای انتقال به این ردیف بکشید.'
            : 'Drag cards from below into this row.'}
        </p>
      )}
    </div>
  );
}
