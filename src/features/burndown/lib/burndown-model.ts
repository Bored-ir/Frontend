import type { BurndownSprint, DailyEffortForm, DailyEffortRecord } from '../types/burndown';
import type { BurndownObservation } from '../../../shared/ui/charts/BurndownChart';

function addDays(date: string, offset: number) {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year!, month! - 1, day! + offset));
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
}

export function parseStoryPointsToHundredths(value: string) {
  const match = /^(?:(\d+)(?:\.(\d{1,2}))?|\.(\d{1,2}))$/.exec(value.trim());
  if (!match) return null;

  const whole = Number(match[1] ?? '0');
  const fraction = Number((match[2] ?? match[3] ?? '').padEnd(2, '0'));
  const hundredths = whole * 100 + fraction;
  return Number.isSafeInteger(hundredths) ? hundredths : null;
}

export function getDailyEffortPointValues(form: DailyEffortForm) {
  const hasActualPoints = form.actualPoints.trim() !== '';
  const hasEstimatedPoints = form.estimatedPoints.trim() !== '';
  if (!hasActualPoints && !hasEstimatedPoints) return null;

  const actualHundredths = hasActualPoints ? parseStoryPointsToHundredths(form.actualPoints) : 0;
  const estimatedHundredths = hasEstimatedPoints
    ? parseStoryPointsToHundredths(form.estimatedPoints)
    : 0;
  if (actualHundredths === null || estimatedHundredths === null) return null;

  return {
    actualPoints: actualHundredths / 100,
    estimatedPoints: estimatedHundredths / 100,
  };
}

function toHundredths(value: number) {
  return Math.round((value + Number.EPSILON) * 100);
}

function fromHundredths(value: number) {
  return Number((value / 100).toFixed(2));
}

function sumStoryPoints(values: readonly number[]) {
  return fromHundredths(values.reduce((total, value) => total + toHundredths(value), 0));
}

export function sprintDayDate(sprint: BurndownSprint, day: number) {
  return addDays(sprint.startDate, day - 1);
}

export function getSprintDay(sprint: BurndownSprint, date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const [startYear, startMonth, startDay] = sprint.startDate.split('-').map(Number);
  const elapsed =
    (Date.UTC(year!, month! - 1, day!) - Date.UTC(startYear!, startMonth! - 1, startDay!)) /
    86_400_000;
  return elapsed + 1;
}

export function getSprintEndDate(sprint: BurndownSprint) {
  return sprintDayDate(sprint, sprint.durationDays);
}

export function getSprintSummary(
  sprint: BurndownSprint,
  efforts: readonly DailyEffortRecord[],
  throughDate: string,
) {
  const visible = efforts.filter((effort) => effort.date <= throughDate);
  const completedPoints = sumStoryPoints(visible.map((effort) => effort.actualPoints));
  const completedTasks = visible.reduce((total, effort) => total + effort.completedTasks, 0);
  const remainingPoints = fromHundredths(
    Math.max(0, toHundredths(sprint.initialPoints) - toHundredths(completedPoints)),
  );
  const completedPercentage =
    sprint.initialPoints > 0 ? (completedPoints / sprint.initialPoints) * 100 : 0;
  const remainingPercentage =
    sprint.initialPoints > 0 ? (remainingPoints / sprint.initialPoints) * 100 : 0;
  return {
    totalCommitted: sprint.initialPoints,
    completedPoints,
    completedPercentage,
    remainingPoints,
    remainingPercentage,
    taskCount: sprint.taskCount,
    completedTasks: Math.min(completedTasks, sprint.taskCount),
  };
}

export function buildBurndownObservations(
  sprint: BurndownSprint,
  efforts: readonly DailyEffortRecord[],
  formatDay: (date: string, day: number) => string,
  includeEstimated = true,
): BurndownObservation[] {
  let actualCompletedHundredths = 0;
  let estimatedCompletedHundredths = 0;

  return Array.from({ length: sprint.durationDays }, (_, index) => {
    const day = index + 1;
    const date = sprintDayDate(sprint, day);
    const records = efforts.filter((effort) => effort.date === date);
    let actual: number | null = null;
    let estimated: number | null = null;

    if (day === 1 && records.length === 0) {
      actual = includeEstimated ? sprint.initialPoints : null;
      estimated = sprint.initialPoints;
    } else if (records.length > 0) {
      actualCompletedHundredths += records.reduce(
        (sum, record) => sum + toHundredths(record.actualPoints),
        0,
      );
      estimatedCompletedHundredths += records.reduce(
        (sum, record) => sum + toHundredths(record.estimatedPoints),
        0,
      );
      actual = fromHundredths(
        Math.max(0, toHundredths(sprint.initialPoints) - actualCompletedHundredths),
      );
      estimated = fromHundredths(
        Math.max(0, toHundredths(sprint.initialPoints) - estimatedCompletedHundredths),
      );
    }

    return {
      id: date,
      label: formatDay(date, day),
      ideal: (sprint.initialPoints * (sprint.durationDays - day)) / (sprint.durationDays - 1),
      actual,
      ...(includeEstimated ? { estimated } : {}),
      ...(records.length > 0
        ? {
            actualCompleted: fromHundredths(actualCompletedHundredths),
            actualRemaining: actual,
            estimatedCompleted: fromHundredths(estimatedCompletedHundredths),
            estimatedRemaining: estimated,
          }
        : {}),
    };
  });
}

function csvCell(value: string | number) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildContributionCsv(
  records: readonly DailyEffortRecord[],
  members: ReadonlyMap<string, string>,
  headers: readonly [string, string, string, string, string],
) {
  const rows = [
    headers,
    ...records.map(
      (record) =>
        [
          record.date,
          members.get(record.memberId) ?? record.memberId,
          record.estimatedPoints,
          record.actualPoints,
          record.description,
        ] as const,
    ),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}
