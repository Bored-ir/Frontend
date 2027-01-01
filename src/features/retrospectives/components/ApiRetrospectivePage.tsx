import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { formatDateOnly, tr, type Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import {
  SprintCalendarChip,
  type SprintCalendar,
} from '../../../shared/ui/navigation/SprintCalendarChip';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { glassPanelClass } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import {
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PlusIcon,
  SettingsIcon,
  TrashIcon,
  UnlockIcon,
} from '../../../shared/ui/primitives/icons';
import { orderedEntries, useRetrospectiveQueries } from '../hooks/useRetrospectiveQueries';
import { retroApiCopy, translations } from '../lib/translations';
import { RetrospectiveAddListLane } from './RetrospectiveAddListLane';
import { RetrospectiveShell } from './RetrospectiveShell';
import { EditAccessIcon } from './RetrospectiveIcons';
import { RetrospectiveEntryCard } from './RetrospectiveEntryCard';
import { RetrospectiveSettingsDialog, type RetroPerson } from './RetrospectiveSettingsDialog';
import { RetrospectiveActionDialog, type RetroAction } from './RetrospectiveActionDialog';
import type { Retro } from '../api/retrospective-schemas';

export function ApiRetrospectivePage({
  board,
  boardHref,
  accountId,
  isAdmin,
  sprint,
  onSprintChange,
  calendar,
  people,
  rosterError,
  retryRoster,
  language,
  theme,
}: {
  board: number;
  boardHref: string;
  accountId: number | null;
  isAdmin: boolean;
  sprint: number | undefined;
  onSprintChange: (number: number) => void;
  calendar: SprintCalendar | undefined;
  people: RetroPerson[];
  rosterError: unknown;
  retryRoster: () => void;
  language: Language;
  theme: 'light' | 'dark';
}) {
  const controller = useRetrospectiveQueries({
    board,
    sprint,
    isAdmin,
    accountId,
    refreshPermissions: retryRoster,
  });
  const { retro, permissions, actions, writer, collection, detail, discovered, refresh } =
    controller;
  const [dialog, setDialog] = useState<RetroAction | { kind: 'settings'; retro?: Retro } | null>(
    null,
  );
  const [selected, setSelected] = useState<number>();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(clock);
  }, []);
  const lanesRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const copy = translations[language];
  const apiCopy = retroApiCopy[language];
  const number = new Intl.NumberFormat(language);
  const lanes = [...(retro?.lists ?? [])].sort((a, b) => a.position - b.position);
  const activeList = lanes.find((lane) => lane.id === selected) ?? lanes[0];
  const error = collection.error ?? detail.error;
  const status = error instanceof ApiError ? error.status : null;
  const denied = status === 401 || status === 403 || status === 404;
  const pending =
    !denied && sprint !== undefined && (collection.isPending || (discovered && detail.isPending));
  const accessError = status === 403 || status === 404;
  const unavailable =
    accessError || (!isAdmin && sprint !== undefined && !pending && !retro && !error);
  const customDate = retro?.sprint_date !== calendar?.dates.start_date ? retro?.sprint_date : null;
  const VisibilityIcon = retro?.is_visible ? EyeIcon : EyeOffIcon;
  const LockStateIcon = retro?.is_editable ? UnlockIcon : LockIcon;
  const initialLoading = sprint !== undefined && pending && !retro && !error;

  function open(next: NonNullable<typeof dialog>) {
    writer.reset();
    setDialog(next);
  }

  function saved() {
    const removed =
      dialog?.kind === 'deleteList' ||
      dialog?.kind === 'deleteEntry' ||
      dialog?.kind === 'deleteRetro';
    setDialog(null);
    if (removed)
      requestAnimationFrame(() => {
        const buttons = [
          ...(lanesRef.current?.querySelectorAll<HTMLElement>('[data-retro-focus]') ?? []),
        ];
        (buttons.find((button) => button.getClientRects().length > 0) ?? titleRef.current)?.focus();
      });
  }

  if (initialLoading) {
    return (
      <RetrospectiveShell language={language} theme={theme} embedded>
        <section className="retro-main retro-api retro-initial-loading text-text">
          <p role="status" className="retro-state-message">
            {copy.loading}
          </p>
        </section>
      </RetrospectiveShell>
    );
  }

  return (
    <RetrospectiveShell language={language} theme={theme} embedded>
      <section className="retro-main retro-api text-text">
        <div className="mx-auto w-full max-w-360 px-3 pt-4 pb-5 sm:px-5 sm:pt-6 sm:pb-7 lg:px-7">
          <header className="retro-page-heading mb-3 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <h1
              ref={titleRef}
              tabIndex={-1}
              className={`retro-page-title${language === 'fa' ? ' retro-page-title--fa' : ''}`}
            >
              <span className="sr-only">{copy.title}</span>
              <span aria-hidden="true">{copy.titleLine1}</span>
              <span aria-hidden="true">{copy.titleLine2}</span>
              <span aria-hidden="true">{copy.titleLine3}</span>
            </h1>
            {!denied && (retro || calendar) && (
              <div className="retro-sprint-controls retro-api-header-controls">
                {(calendar || customDate) && (
                  <SprintCalendarChip
                    className="retro-sprint-date"
                    iconClassName="retro-field-icon retro-sprint-date__icon"
                  >
                    {calendar && (
                      <>
                        <span className="sprint-calendar-range">{calendar.dateRange}</span>
                        {calendar.day !== null && (
                          <>
                            <span aria-hidden="true">{' · '}</span>
                            <span>
                              {tr(language, 'Day', 'روز')} {number.format(calendar.day)}{' '}
                              {tr(language, 'of', 'از')} {number.format(calendar.duration)}
                            </span>
                          </>
                        )}
                      </>
                    )}
                    {customDate && (
                      <span className={calendar ? 'block' : undefined}>
                        {apiCopy.sprintDate}
                        {' · '}
                        <time dateTime={customDate}>{formatDateOnly(customDate, language)}</time>
                      </span>
                    )}
                  </SprintCalendarChip>
                )}
                {retro && isAdmin && (
                  <Button
                    variant="ghost"
                    className="retro-sprint-date retro-api-settings-trigger"
                    aria-haspopup="dialog"
                    leadingIcon={
                      <SettingsIcon className="retro-field-icon retro-sprint-date__icon" />
                    }
                    onClick={() => open({ kind: 'settings', retro })}
                    disabled={writer.busy}
                  >
                    {apiCopy.settings}
                  </Button>
                )}
                {retro && (
                  <div className="retro-api-statuses grid grid-cols-2 gap-2">
                    <span className="relative inline-flex items-center justify-center rounded-control bg-surface-2 px-3 py-1.5 text-xs">
                      <VisibilityIcon className="retro-field-icon retro-sprint-date__icon" />
                      {retro.is_visible ? apiCopy.published : apiCopy.hidden}
                    </span>
                    <span className="relative inline-flex items-center justify-center rounded-control bg-surface-2 px-3 py-1.5 text-xs">
                      <LockStateIcon className="retro-field-icon retro-sprint-date__icon" />
                      {retro.is_editable ? apiCopy.unlocked : apiCopy.locked}
                    </span>
                  </div>
                )}
              </div>
            )}
            {retro && !denied && (retro.title || retro.summary) && (
              <h2 className="retro-board-title text-lg font-semibold wrap-anywhere">
                {retro.summary ? (
                  <Tooltip content={retro.summary} touch>
                    <button
                      type="button"
                      className="min-h-8 max-w-full cursor-pointer rounded-control text-start focus-visible:shadow-focus"
                    >
                      <bdi>{retro.title || apiCopy.summary}</bdi>
                    </button>
                  </Tooltip>
                ) : (
                  <bdi>{retro.title}</bdi>
                )}
              </h2>
            )}
          </header>
          {unavailable ? (
            <div className={`${glassPanelClass} max-w-lg space-y-4 rounded-card p-5 sm:p-6`}>
              <div className="space-y-2" role={accessError ? 'alert' : 'status'}>
                <h2 className="text-lg font-semibold">
                  {accessError && (
                    <>
                      {number.format(status)}
                      {' · '}
                    </>
                  )}
                  {status === 403 ? apiCopy.accessDenied : apiCopy.unavailable}
                </h2>
                <p className="text-sm text-text-muted">
                  {status === 403 ? apiCopy.accessDeniedMessage : apiCopy.absent}
                </p>
              </div>
              <AppLink
                href={boardHref}
                className="inline-flex min-h-button-md items-center rounded-control border border-border px-3 text-sm font-medium hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
              >
                {apiCopy.backToBoard}
              </AppLink>
            </div>
          ) : (
            <SprintRequestError
              error={error}
              language={language}
              onRetry={() => {
                void refresh();
              }}
              {...(writer.saved && error ? { message: apiCopy.refreshFailed } : {})}
            />
          )}
          <p role="status" className="sr-only">
            {writer.saved ? apiCopy.saved : ''}
          </p>
          {!unavailable && dialog === null && (
            <SprintRequestError error={writer.error} language={language} />
          )}
          {sprint === undefined ? (
            <p role="status">{apiCopy.noSprint}</p>
          ) : pending ? (
            <p role="status">{copy.loading}</p>
          ) : !retro && !denied && !unavailable ? (
            <div className="retro-state-area grid justify-items-start gap-3">
              {!error && <p role="status">{apiCopy.absent}</p>}
              {!error && discovered && (
                <Button
                  variant="outline"
                  onClick={() => {
                    void refresh();
                  }}
                >
                  {language === 'fa' ? 'تلاش دوباره' : 'Retry'}
                </Button>
              )}
              {!error && isAdmin && !discovered && (
                <Button disabled={writer.busy} onClick={() => open({ kind: 'settings' })}>
                  {apiCopy.create}
                </Button>
              )}
            </div>
          ) : retro && !denied ? (
            <section ref={lanesRef} aria-label={copy.title}>
              <div className="retro-mobile-categories" role="group" aria-label={copy.selectColumn}>
                {lanes.map((list) => (
                  <button
                    type="button"
                    key={list.id}
                    className="retro-category-tab"
                    aria-pressed={activeList?.id === list.id}
                    data-retro-focus={activeList?.id === list.id ? '' : undefined}
                    onClick={() => setSelected(list.id)}
                  >
                    <bdi>{list.name}</bdi>
                  </button>
                ))}
                {permissions?.canManageLists && (
                  <button
                    type="button"
                    className="retro-category-tab retro-category-tab--add"
                    data-retro-focus={lanes.length === 0 ? '' : undefined}
                    onClick={() => open({ kind: 'addList' })}
                    disabled={writer.busy}
                  >
                    <PlusIcon />
                    {copy.addList}
                  </button>
                )}
              </div>
              <div className="retro-board-track">
                {lanes.map((list) => {
                  const entries = orderedEntries(list);
                  const permitted = entries.filter((entry) => permissions?.reorderable(entry));
                  return (
                    <section
                      key={list.id}
                      aria-label={list.name}
                      className={`${glassPanelClass} retro-column${activeList?.id === list.id ? ' retro-column--active-mobile' : ''}`}
                    >
                      <header className="retro-column__header">
                        <h3
                          tabIndex={-1}
                          data-retro-focus={activeList?.id === list.id ? '' : undefined}
                          className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere"
                        >
                          {list.description.trim() ? (
                            <Tooltip content={list.description} className="max-w-full" touch>
                              <button
                                type="button"
                                className="min-h-8 max-w-full cursor-pointer rounded-control text-start focus-visible:outline-none focus-visible:shadow-focus"
                              >
                                <bdi>{list.name}</bdi>
                              </button>
                            </Tooltip>
                          ) : (
                            <bdi>{list.name}</bdi>
                          )}
                        </h3>
                        {permissions?.canManageLists && (
                          <div className="retro-column__actions">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${copy.editList} ${list.name}`}
                              disabled={writer.busy}
                              onClick={() => open({ kind: 'renameList', list })}
                            >
                              <EditAccessIcon className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${copy.deleteColumn} ${list.name}`}
                              disabled={writer.busy}
                              onClick={() => open({ kind: 'deleteList', list })}
                            >
                              <TrashIcon className="size-4" />
                            </Button>
                          </div>
                        )}
                      </header>
                      {list.description.trim() && (
                        <p
                          dir="auto"
                          className="mb-2 text-xs whitespace-pre-wrap text-text-muted wrap-anywhere"
                        >
                          {list.description}
                        </p>
                      )}
                      <div className="retro-column__cards">
                        {entries.map((entry) => {
                          const index = permitted.indexOf(entry);
                          return (
                            <RetrospectiveEntryCard
                              key={entry.id}
                              entry={entry}
                              now={now}
                              isAdmin={isAdmin}
                              accountId={accountId}
                              language={language}
                              controller={controller}
                              canDelete={Boolean(permissions?.canDeleteEntry(list, entry))}
                              author={people.find((person) => person.id === entry.created_by)?.name}
                              earlier={index > 0}
                              later={index >= 0 && index < permitted.length - 1}
                              onMove={(step) => {
                                void actions.moveEntry(list, entry.id, { step });
                              }}
                              onDropEntry={(entryId) => {
                                void actions.moveEntry(list, entryId, { targetId: entry.id });
                              }}
                              onDelete={() => open({ kind: 'deleteEntry', entry })}
                            />
                          );
                        })}
                      </div>
                      {permissions?.canComment && (
                        <Button
                          variant="ghost"
                          size="sm"
                          leadingIcon={<PlusIcon />}
                          className="retro-add-comment mt-3 w-full"
                          disabled={writer.busy}
                          onClick={() => open({ kind: 'comment', list })}
                        >
                          {copy.addComment}
                        </Button>
                      )}
                    </section>
                  );
                })}
                {permissions?.canManageLists && (
                  <RetrospectiveAddListLane
                    label={copy.addList}
                    onClick={() => {
                      if (!writer.busy) open({ kind: 'addList' });
                    }}
                  />
                )}
              </div>
            </section>
          ) : null}
          {dialog?.kind === 'settings' && sprint !== undefined && (
            <RetrospectiveSettingsDialog
              retro={dialog.retro}
              sprint={sprint}
              people={people}
              rosterError={rosterError}
              retryRoster={retryRoster}
              language={language}
              busy={writer.busy}
              error={writer.error}
              canSave={isAdmin && !denied && (dialog.retro ? Boolean(retro) : !discovered)}
              onClose={() => {
                if (!writer.busy) setDialog(null);
              }}
              onDelete={
                isAdmin && retro && !denied && dialog.retro
                  ? () => open({ kind: 'deleteRetro' })
                  : undefined
              }
              onSave={(patch) => {
                const write = dialog.retro
                  ? actions.update(patch, onSprintChange)
                  : actions.create(patch);
                void write.then((ok) => {
                  if (ok) saved();
                });
              }}
            />
          )}
          {dialog && dialog.kind !== 'settings' && (
            <RetrospectiveActionDialog
              action={dialog}
              isAdmin={isAdmin && !denied}
              onClose={() => {
                if (!writer.busy) setDialog(null);
              }}
              onSaved={saved}
              language={language}
              controller={controller}
            />
          )}
        </div>
      </section>
    </RetrospectiveShell>
  );
}
