import { useMemo } from 'react';

import { BurndownChart } from '../../../shared/ui/charts/BurndownChart';
import { glassFieldClass } from '../../../shared/ui/glass';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { StatCard } from '../../../shared/ui/primitives/StatCard';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { CalendarIcon, FilterIcon } from '../../../shared/ui/primitives/icons';
import { useBurndownBoard } from '../hooks/useBurndownBoard';
import { burndownMembers, burndownSprints } from '../lib/mock-data';
import {
  buildContributionCsv,
  buildBurndownObservations,
  getDailyEffortPointValues,
  getSprintEndDate,
  getSprintDay,
  getSprintSummary,
} from '../lib/burndown-model';
import { burndownCopy } from '../lib/translations';
import type { BurndownPreviewConfiguration } from '../types/burndown';
import { BurndownContributionLog } from './BurndownContributionLog';
import { BurndownDailyEffort } from './BurndownDailyEffort';
import { CsvIcon, SprintAccessIcon, SummaryIcon } from './BurndownIcons';

import './burndown.css';

export function BurndownPage({
  configuration,
  sprintSelection,
}: {
  configuration: BurndownPreviewConfiguration;
  sprintSelection?: { number: number | undefined; onChange: (number: number) => void };
}) {
  const { theme, role, pageState, language } = configuration;
  const copy = burndownCopy[language];
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const selectedSprint =
    sprintSelection && burndownSprints.find((sprint) => sprint.number === sprintSelection.number);
  const board = useBurndownBoard(pageState === 'empty', selectedSprint?.id);
  const Page = sprintSelection ? 'section' : 'main';
  const sprintOptions = burndownSprints.map((item) => ({
    value: item.id,
    label: `${copy.sprint} ${number.format(item.number)}${item.active ? ` (${copy.active})` : ''}`,
  }));
  function changeSprint(id: string) {
    if (!sprintSelection) {
      board.changeSprint(id);
      return;
    }
    const sample = burndownSprints.find((sprint) => sprint.id === id);
    if (sample) sprintSelection.onChange(sample.number);
  }
  const sampleUnavailable = sprintSelection && !selectedSprint;
  if (sampleUnavailable) {
    const sprintNumber = sprintSelection.number;
    sprintOptions.unshift({
      value: 'unavailable',
      label:
        sprintNumber === undefined ? copy.sprint : `${copy.sprint} ${number.format(sprintNumber)}`,
    });
  }
  const sprintSelector = (
    <SelectField
      label={copy.sprint}
      options={sprintOptions}
      value={sampleUnavailable ? 'unavailable' : board.sprintId}
      onValueChange={changeSprint}
      surface="glass"
      containerClassName="burndown-sprint-select__field"
      className="burndown-header-select ps-10 text-xs"
    />
  );
  const isAdmin = role === 'admin';
  const isForbidden = pageState === 'forbidden' || (!isAdmin && board.accessMode === 'disable');
  const canEdit = isAdmin || board.accessMode === 'edit';
  const dateLocale = language === 'fa' ? 'fa-IR-u-ca-persian' : locale;
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(dateLocale, { month: 'short', day: '2-digit' }),
    [dateLocale],
  );
  const yearFormat = useMemo(
    () => new Intl.DateTimeFormat(dateLocale, { year: 'numeric' }),
    [dateLocale],
  );
  const sprint = board.activeSprint;
  const allEfforts = board.efforts;
  const selectedDay = Math.min(
    sprint.durationDays,
    Math.max(1, getSprintDay(sprint, board.selectedDate)),
  );
  const summary = getSprintSummary(sprint, allEfforts, board.selectedDate);
  const chartEfforts = allEfforts.filter(
    (effort) =>
      effort.date <= board.selectedDate &&
      (!board.memberFilter || effort.memberId === board.memberFilter),
  );
  const observations = buildBurndownObservations(
    sprint,
    chartEfforts,
    (date, day) =>
      `${copy.day} ${number.format(day)} · ${dateFormat.format(new Date(`${date}T12:00:00`))}`,
    pageState !== 'empty' || allEfforts.length > 0,
  );
  const dateRange = `${dateFormat.format(new Date(`${sprint.startDate}T12:00:00`))} – ${dateFormat.format(new Date(`${getSprintEndDate(sprint)}T12:00:00`))}, ${yearFormat.format(new Date(`${sprint.startDate}T12:00:00`))}`;
  const exportEfforts = allEfforts
    .slice()
    .sort((left, right) => right.date.localeCompare(left.date));
  const selectedDayHasRecord = allEfforts.some(
    (effort) => effort.date === board.selectedDate && effort.memberId === 'sarah',
  );
  const formEnabled = canEdit;
  const canSubmitEffort = getDailyEffortPointValues(board.form) !== null;
  const selectedDaySubtitle = `${copy.day} ${number.format(selectedDay)}`;
  const now = new Date();
  const todayId = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  function exportCsv() {
    const memberNames = new Map(burndownMembers.map((member) => [member.id, member.name]));
    const csv = buildContributionCsv(exportEfforts, memberNames, [
      copy.date,
      copy.member,
      copy.estimatedColumn,
      copy.actualColumn,
      copy.descriptionColumn,
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${copy.csvFilename}-${sprint.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const accessLabel = `${copy.accessMode}: ${copy[board.accessMode]}`;
  const memberOptions = [
    { value: '', label: copy.allMembers },
    ...burndownMembers.map((member) => ({ value: member.id, label: member.name })),
  ];
  if (pageState === 'loading') {
    return (
      <Page
        className="grid min-h-screen place-items-center p-6 text-center text-text"
        data-theme={theme}
        dir={language === 'fa' ? 'rtl' : 'ltr'}
        lang={language}
      >
        <p role="status" className="burndown-state-message">
          {copy.loading}
        </p>
      </Page>
    );
  }

  return (
    <Page
      className={`burndown-page mx-auto w-full max-w-[90rem] min-w-0 px-3 pb-8 pt-4 sm:px-5 sm:pt-6 lg:px-7${isForbidden ? ' burndown-page--forbidden' : ''}`}
    >
      {sprintSelection && <Badge className="mb-2">{copy.sampleNotice}</Badge>}
      <header
        className={`burndown-page-heading mb-6 flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center sm:justify-between${isForbidden ? ' burndown-page-heading--forbidden' : ''}`}
      >
        <h1
          aria-label={copy.title}
          className={`burndown-title${language === 'fa' ? ' burndown-title--fa' : ''}`}
        >
          {copy.title.split(/\s+/).map((word, index) => (
            <span key={`${word}-${index}`}>{word}</span>
          ))}
        </h1>
        <div
          className={`burndown-header-controls${isForbidden ? ' burndown-header-controls--forbidden' : ''}`}
        >
          <div className="burndown-sprint-select">
            {sprintSelector}
            {isAdmin && !sampleUnavailable ? (
              <button
                type="button"
                className="burndown-access-toggle"
                aria-label={accessLabel}
                title={accessLabel}
                onClick={(event) => {
                  event.stopPropagation();
                  board.changeAccessMode();
                }}
              >
                <SprintAccessIcon mode={board.accessMode} />
              </button>
            ) : null}
          </div>
          {!sampleUnavailable && (
            <div className={`${glassFieldClass} burndown-date-field`}>
              <CalendarIcon className="burndown-date-icon" />
              <span
                className="min-w-0 truncate"
                title={`${dateRange} · ${selectedDaySubtitle} ${copy.of} ${number.format(sprint.durationDays)}`}
              >
                {dateRange} · {selectedDaySubtitle} {copy.of} {number.format(sprint.durationDays)}
              </span>
            </div>
          )}
          {!sampleUnavailable && !isForbidden ? (
            <div className="burndown-sprint-select burndown-filter-select">
              <SelectField
                label={copy.filterMember}
                options={memberOptions}
                value={board.memberFilter}
                onValueChange={board.setMemberFilter}
                surface="glass"
                containerClassName="burndown-sprint-select__field"
                className="burndown-filter-trigger text-xs"
              />
              <FilterIcon className="burndown-filter-icon" />
            </div>
          ) : null}
          {!sampleUnavailable && !isForbidden ? (
            <Button
              variant="soft"
              size="sm"
              className="burndown-export-button"
              surface="glass"
              leadingIcon={<CsvIcon />}
              onClick={exportCsv}
              disabled={isForbidden}
            >
              {copy.exportCsv}
            </Button>
          ) : null}
        </div>
      </header>

      {sampleUnavailable ? (
        <p className="burndown-state-message" role="status">
          {copy.noSprintSample}
        </p>
      ) : isForbidden ? (
        <section className="burndown-state-area" aria-live="polite">
          <p className="burndown-state-message">{copy.forbidden}</p>
        </section>
      ) : (
        <>
          <section
            aria-label={copy.totalCommitted}
            className="burndown-summary-grid mb-3 grid min-w-0 grid-cols-1 gap-3 lg:mb-4"
          >
            <StatCard
              label={copy.totalCommitted}
              value={
                <span className="text-primary-foreground">
                  {number.format(summary.totalCommitted)}
                </span>
              }
              unit={copy.storyPoints}
              supportingText={`${number.format(summary.taskCount)} ${copy.tasks}`}
              icon={<SummaryIcon kind="total" />}
              density="compact"
            />
            <StatCard
              label={copy.completedPoints}
              value={
                <span className="text-primary-foreground">
                  {number.format(summary.completedPoints)}
                </span>
              }
              unit={`${copy.storyPoints} (${percent.format(summary.completedPercentage / 100)})`}
              supportingText={`${number.format(summary.completedTasks)} / ${number.format(summary.taskCount)} ${copy.tasks}`}
              icon={<SummaryIcon kind="completed" />}
              density="compact"
            />
            <StatCard
              label={copy.remainingPoints}
              value={
                <span className="text-primary-foreground">
                  {number.format(summary.remainingPoints)}
                </span>
              }
              unit={`${copy.storyPoints} ${copy.left}`}
              supportingText={`${number.format(Math.max(0, summary.taskCount - summary.completedTasks))} ${copy.tasks} ${copy.left}`}
              icon={<SummaryIcon kind="remaining" />}
              density="compact"
            />
          </section>

          <BurndownChart
            key={sprint.id}
            title={copy.chart}
            unit={copy.storyPoints}
            data={{ state: 'ready', observations }}
            surface="glass"
            compactInteraction
            showEmptyMessage={false}
            todayId={todayId}
            locale={locale}
            labels={{
              ideal: copy.ideal,
              actual: copy.actual,
              estimated: copy.estimated,
              today: copy.today,
              pointsDone: copy.pointsDone,
              pointsLeft: copy.pointsLeft,
              missing: copy.missing,
              table: copy.chartTable,
              tableHide: copy.chartTableHide,
              observation: copy.day,
              loading: copy.loading,
              empty: copy.noChartData,
            }}
          />

          <div
            className={`burndown-effort-layout${canEdit ? ' burndown-effort-layout--with-form lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.7fr)]' : ''} mt-3 grid min-w-0 grid-cols-1 items-start gap-3 lg:gap-4`}
          >
            {canEdit ? (
              <BurndownDailyEffort
                copy={copy}
                language={language}
                form={board.form}
                minDate={sprint.startDate}
                maxDate={getSprintEndDate(sprint)}
                canEdit={formEnabled}
                canSubmit={canSubmitEffort}
                hasExistingRecord={selectedDayHasRecord}
                onDateChange={board.changeDate}
                onFormChange={board.updateForm}
                onSave={() => board.saveEffort(formEnabled)}
              />
            ) : null}
            <BurndownContributionLog
              copy={copy}
              records={allEfforts}
              sprintRecords={allEfforts}
              sprint={sprint}
              members={burndownMembers}
              language={language}
            />
          </div>
        </>
      )}
    </Page>
  );
}
