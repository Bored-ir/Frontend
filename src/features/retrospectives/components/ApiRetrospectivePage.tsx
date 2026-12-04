import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { formatDateOnly, tr, type Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import {
  SprintCalendarChip,
  type SprintCalendar,
} from '../../../shared/ui/navigation/SprintCalendarChip';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { glassPanelClass } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { PlusIcon, TrashIcon } from '../../../shared/ui/primitives/icons';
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
  const denied = error instanceof ApiError && [401, 403, 404].includes(error.status);
  const pending =
    sprint !== undefined && (collection.isPending || (discovered && detail.isPending));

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

  return (
    <RetrospectiveShell language={language} theme={theme} embedded>
      <section className="retro-main retro-api px-4 py-5 text-text sm:px-6 sm:py-7 lg:px-8">
        <div className="mx-auto w-full max-w-360">
          <header className="retro-page-heading mb-3 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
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
                {retro && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-control bg-surface-2 px-3 py-2 text-xs">
                      {retro.is_visible ? apiCopy.published : apiCopy.hidden}
                    </span>
                    <span className="rounded-control bg-surface-2 px-3 py-2 text-xs">
                      {retro.is_editable ? apiCopy.unlocked : apiCopy.locked}
                    </span>
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="outline"
                        surface="glass"
                        className="min-h-button-md"
                        onClick={() => open({ kind: 'settings', retro })}
                        disabled={writer.busy}
                      >
                        {apiCopy.settings}
                      </Button>
                    )}
                  </div>
                )}
                {calendar && (
                  <SprintCalendarChip
                    className="retro-sprint-date"
                    iconClassName="retro-field-icon retro-sprint-date__icon"
                  >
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
                  </SprintCalendarChip>
                )}
                {retro?.sprint_date && retro.sprint_date !== calendar?.dates.start_date && (
                  <SprintCalendarChip
                    className="retro-sprint-date"
                    iconClassName="retro-field-icon retro-sprint-date__icon"
                  >
                    {apiCopy.sprintDate}
                    {' · '}
                    <time dateTime={retro.sprint_date}>
                      {formatDateOnly(retro.sprint_date, language)}
                    </time>
                  </SprintCalendarChip>
                )}
              </div>
            )}
          </header>
          <SprintRequestError
            error={error}
            language={language}
            onRetry={() => {
              void refresh();
            }}
            {...(writer.saved && error ? { message: apiCopy.refreshFailed } : {})}
          />
          <p
            role="status"
            className={
              writer.saved && dialog === null && !error ? 'mb-3 text-sm text-text-muted' : 'sr-only'
            }
          >
            {writer.saved ? apiCopy.saved : ''}
          </p>
          {dialog === null && <SprintRequestError error={writer.error} language={language} />}
          {sprint === undefined ? (
            <p role="status">{apiCopy.noSprint}</p>
          ) : pending ? (
            <p role="status">{copy.loading}</p>
          ) : !retro && !denied ? (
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
              {(retro.title || retro.summary) && (
                <h2 className="mb-2 text-lg font-semibold wrap-anywhere">
                  {retro.summary ? (
                    <Tooltip content={retro.summary} touch>
                      <button
                        type="button"
                        className="min-h-8 max-w-full cursor-pointer rounded-control text-start underline decoration-dotted underline-offset-4 focus-visible:shadow-focus"
                      >
                        <bdi>{retro.title || apiCopy.summary}</bdi>
                      </button>
                    </Tooltip>
                  ) : (
                    <bdi>{retro.title}</bdi>
                  )}
                </h2>
              )}
              {lanes.length === 0 && <p className="mb-3 text-text-muted">{copy.noColumns}</p>}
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
                          <bdi>{list.name}</bdi>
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
                      {list.description && (
                        <p className="mb-2 text-sm wrap-anywhere" dir="auto">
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
