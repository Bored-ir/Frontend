import { useMemo, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { formatDateOnly, formatDateOnlyRange, type Language } from '../../../shared/config/locale';
import { BurndownChart } from '../../../shared/ui/charts/BurndownChart';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { glassPanelClass } from '../../../shared/ui/glass';
import {
  SprintCalendarChip,
  type SprintCalendar,
} from '../../../shared/ui/navigation/SprintCalendarChip';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { EyeIcon, LockIcon, PencilIcon } from '../../../shared/ui/primitives/icons';
import type { BurndownFilters } from '../api/burndown-schemas';
import { useBurndownQueries } from '../hooks/useBurndownQueries';
import { reportedEffort } from '../lib/reported-effort';
import { burndownApiCopy, burndownCopy } from '../lib/translations';
import { ContributionRows } from './BurndownContributionLog';
import { BurndownCsvButton } from './BurndownCsvButton';
import { BurndownReportEditor, type ReportDrafts } from './BurndownReportEditor';
import { BurndownReportFilters } from './BurndownReportFilters';
import { BurndownSprintCards, BurndownSprintSummary } from './BurndownSprintSnapshot';
import './burndown.css';

const states = ['editable', 'view_only', 'disabled'] as const;
const accessIcons = { editable: PencilIcon, view_only: EyeIcon, disabled: LockIcon };

function midpointDate(start: string, end: string) {
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const endTime = Date.parse(`${end}T00:00:00Z`);
  return new Date(startTime + Math.floor((endTime - startTime) / 2)).toISOString().slice(0, 10);
}

export function ApiBurndownPage({
  board,
  accountId,
  isAdmin,
  sprint,
  calendar,
  language,
  refreshPermissions,
}: {
  board: number;
  accountId: number | null;
  isAdmin: boolean;
  sprint: number | undefined;
  calendar: SprintCalendar | undefined;
  language: Language;
  refreshPermissions: () => void;
}) {
  const [drafts, setDrafts] = useState<ReportDrafts>({ values: {} });
  const [filters, setFilters] = useState<BurndownFilters>({});
  const [action, setAction] = useState<'report' | 'access'>();
  const controller = useBurndownQueries(
    board,
    sprint,
    accountId,
    isAdmin,
    filters,
    refreshPermissions,
  );
  const { base, log, writer, access, refresh } = controller;
  const copy = burndownCopy[language];
  const apiCopy = burndownApiCopy[language];
  const number = new Intl.NumberFormat(language);
  const data = base.data;
  const logData = log.data;
  const AccessIcon = data ? accessIcons[data.access_state] : PencilIcon;
  const denied = base.error instanceof ApiError && [401, 403, 404].includes(base.error.status);
  const deniedLog = log.error instanceof ApiError && [401, 403, 404].includes(log.error.status);
  const readError = base.error ?? log.error;
  const reportDates = data?.sprint;
  const dates = calendar?.dates ?? reportDates;
  const datesDisagree = Boolean(
    calendar &&
    reportDates &&
    (calendar.dates.start_date !== reportDates.start_date ||
      calendar.dates.end_date !== reportDates.end_date),
  );
  const observations = useMemo(
    () =>
      dates && logData?.entries.length && !deniedLog && !datesDisagree
        ? reportedEffort(dates, logData.entries, filters, language)
        : [],
    [dates, logData, deniedLog, datesDisagree, filters, language],
  );
  const rows = !deniedLog
    ? [...(logData?.entries ?? [])].sort((a, b) => b.report_date.localeCompare(a.report_date))
    : [];
  const filterKey = JSON.stringify(filters);
  const sprintAxisLabels = data
    ? [
        formatDateOnly(data.sprint.start_date, language),
        formatDateOnly(midpointDate(data.sprint.start_date, data.sprint.end_date), language),
        formatDateOnly(data.sprint.end_date, language),
      ]
    : [];

  const initialLoading = sprint !== undefined && base.isPending && !data && !base.error;

  if (initialLoading) {
    return (
      <section className="burndown-page burndown-api burndown-initial-loading">
        <p role="status" className="burndown-state-message">
          {copy.loading}
        </p>
      </section>
    );
  }

  return (
    <section className="burndown-page burndown-api mx-auto w-full max-w-[90rem] min-w-0 px-3 pt-4 pb-8 sm:px-5 sm:pt-6 lg:px-7">
      <header className="burndown-page-heading mb-6 min-w-0 gap-4">
        <h1
          aria-label={copy.title}
          className={`burndown-title${language === 'fa' ? ' burndown-title--fa' : ''}`}
        >
          {copy.title.split(/\s+/).map((word) => (
            <span key={word} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        {data && !denied && sprint !== undefined && (
          <div className="burndown-api-header-side">
            <div className="burndown-header-controls burndown-api-header-controls">
              <SprintCalendarChip
                className="burndown-date-field"
                iconClassName="burndown-date-icon"
              >
                <span className="sprint-calendar-range">
                  {calendar?.dateRange ??
                    formatDateOnlyRange(data.sprint.start_date, data.sprint.end_date, language)}
                </span>
                <span aria-hidden="true"> · </span>
                <span>
                  {copy.day} {number.format(data.day_number)} {copy.of}{' '}
                  {number.format(data.sprint.duration_days)}
                </span>
              </SprintCalendarChip>
              <div className="burndown-api-access-row">
                {isAdmin ? (
                  <div className="burndown-sprint-select burndown-api-solid-field">
                    <SelectField
                      label={apiCopy.currentAccess}
                      containerClassName="burndown-sprint-select__field"
                      surface="solid"
                      value={data.access_state}
                      disabled={writer.busy || base.isError}
                      options={states.map((state) => ({ value: state, label: apiCopy[state] }))}
                      onValueChange={(value) => {
                        const state = states.find((option) => option === value);
                        if (state) {
                          setAction('access');
                          void access(state);
                        }
                      }}
                    />
                    <AccessIcon aria-hidden="true" className="burndown-static-access-icon" />
                  </div>
                ) : (
                  <div className="burndown-date-field burndown-api-solid-field">
                    <AccessIcon aria-hidden="true" className="burndown-static-access-icon" />
                    <span>{apiCopy[data.access_state]}</span>
                  </div>
                )}
                <BurndownCsvButton
                  key={filterKey}
                  board={board}
                  sprint={sprint}
                  language={language}
                  filters={filters}
                  disabled={log.isPending || log.isError}
                />
              </div>
            </div>
          </div>
        )}
      </header>
      <SprintRequestError
        language={language}
        error={readError}
        {...(writer.saved && readError ? { message: apiCopy.refreshFailed } : {})}
        onRetry={() => {
          void refresh();
        }}
      />
      {action === 'access' && <SprintRequestError language={language} error={writer.error} />}
      {sprint === undefined ? (
        <p role="status">{apiCopy.selectSprint}</p>
      ) : base.isPending ? (
        <p role="status">{copy.loading}</p>
      ) : data && !denied ? (
        <>
          <BurndownSprintSummary summary={data.summary} language={language} />
          <BurndownChart
            key={filterKey}
            title={apiCopy.chart}
            unit={apiCopy.reported}
            data={
              log.isPending
                ? { state: 'loading' }
                : datesDisagree
                  ? { state: 'error', message: apiCopy.sprintDatesMismatch }
                  : log.isError && rows.length === 0
                    ? { state: 'error', message: apiCopy.chartError }
                    : observations.length
                      ? { state: 'ready', observations }
                      : { state: 'empty', message: '' }
            }
            series={['estimated', 'actual']}
            surface="glass"
            compactInteraction
            axisLabels={sprintAxisLabels}
            showEmptyMessage={false}
            todayId={data.today}
            locale={language}
            labels={{
              actual: copy.actualColumn,
              estimated: copy.estimatedColumn,
              missing: copy.missing,
              table: copy.chartTable,
              tableHide: copy.chartTableHide,
              observation: copy.date,
              loading: copy.loading,
              today: copy.today,
            }}
          />
          <div className="burndown-effort-layout burndown-effort-layout--with-form mt-3 grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.7fr)] lg:gap-4">
            <BurndownReportEditor
              data={data}
              drafts={drafts}
              setDrafts={setDrafts}
              controller={controller}
              language={language}
              writeError={action === 'access' ? null : writer.error}
              onSaveStart={() => setAction('report')}
            />
            <section
              className={`${glassPanelClass} burndown-contribution-log min-w-0 rounded-card p-4 sm:p-5`}
            >
              <header className="burndown-contribution-log__header mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{copy.contributionLog}</h2>
                <BurndownReportFilters
                  members={data.members}
                  language={language}
                  dates={data.sprint}
                  filters={filters}
                  onApply={setFilters}
                />
              </header>
              <ContributionRows
                copy={copy}
                language={language}
                empty={
                  log.isPending ? (
                    <span role="status">{copy.loading}</span>
                  ) : log.isError ? null : (
                    apiCopy.noFiltered
                  )
                }
                records={rows.map((entry) => ({
                  id: entry.id,
                  date: entry.report_date,
                  name: entry.member_name,
                  estimated: entry.estimated,
                  done: entry.done,
                  description: entry.description,
                }))}
              />
            </section>
          </div>
          <BurndownSprintCards cards={data.cards} language={language} />
        </>
      ) : null}
    </section>
  );
}
