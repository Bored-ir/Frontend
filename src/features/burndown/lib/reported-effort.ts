import { formatDateOnly, tr, type Language } from '../../../shared/config/locale';
import type { BurndownObservation } from '../../../shared/ui/charts/BurndownChart';
import type {
  Burndown,
  BurndownFilters,
  BurndownReport,
  ReportInput,
} from '../api/burndown-schemas';
import { normalizeDigits } from '../../../shared/lib/normalize-digits';
import type { DailyEffortForm } from '../types/burndown';

export function reportedEffort(
  sprint: Pick<Burndown['sprint'], 'start_date' | 'end_date'>,
  entries: BurndownReport[],
  filters: BurndownFilters,
  language: Language,
): BurndownObservation[] {
  const sums = new Map<string, { actual: number | null; estimated: number | null }>();
  for (const entry of entries) {
    const day = sums.get(entry.report_date) ?? { actual: null, estimated: null };
    if (entry.done !== null) day.actual = (day.actual ?? 0) + entry.done;
    if (entry.estimated !== null) day.estimated = (day.estimated ?? 0) + entry.estimated;
    sums.set(entry.report_date, day);
  }

  const from =
    filters.date_from && filters.date_from > sprint.start_date
      ? filters.date_from
      : sprint.start_date;
  const to =
    filters.date_to && filters.date_to < sprint.end_date ? filters.date_to : sprint.end_date;
  const observations: BurndownObservation[] = [];
  const sprintStart = Date.parse(`${sprint.start_date}T00:00:00Z`);
  const dayNumber = new Intl.NumberFormat(language);
  const shortDate = new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR-u-ca-persian' : 'en', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const day = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  for (; day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    const id = day.toISOString().slice(0, 10);
    const values = sums.get(id);
    observations.push({
      id,
      label: formatDateOnly(id, language),
      axisLabel: `${tr(language, 'Day', 'روز')} ${dayNumber.format(1 + (day.getTime() - sprintStart) / 86_400_000)} · ${shortDate.format(day)}`,
      ideal: null,
      actual: values?.actual ?? null,
      estimated: values?.estimated ?? null,
    });
  }
  return observations;
}

export function reportForm(date: string, report: BurndownReport | undefined): DailyEffortForm {
  return {
    date,
    estimatedPoints: report?.estimated?.toString() ?? '',
    actualPoints: report?.done?.toString() ?? '',
    description: report?.description ?? '',
  };
}

export function reportChanges(form: DailyEffortForm, saved: DailyEffortForm): ReportInput {
  const body: ReportInput = { report_date: form.date };
  const toNumber = (value: string) => {
    const normalized = normalizeDigits(value.trim());
    if (normalized === '') return null;
    return /^\d+$/.test(normalized) ? Number(normalized) : NaN;
  };
  if (form.estimatedPoints !== saved.estimatedPoints)
    body.estimated = toNumber(form.estimatedPoints);
  if (form.actualPoints !== saved.actualPoints) body.done = toNumber(form.actualPoints);
  if (form.description !== saved.description) body.description = form.description;
  return body;
}
