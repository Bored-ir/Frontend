import { useState, type Dispatch, type SetStateAction } from 'react';
import type { Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { DateOnlyPicker } from '../../../shared/ui/overlays/DateOnlyPicker';
import { reportInput, type Burndown } from '../api/burndown-schemas';
import type { useBurndownQueries } from '../hooks/useBurndownQueries';
import { reportChanges, reportForm } from '../lib/reported-effort';
import { burndownApiCopy, burndownCopy } from '../lib/translations';
import type { DailyEffortForm } from '../types/burndown';
import { BurndownDailyEffort } from './BurndownDailyEffort';

type Draft = Partial<Omit<DailyEffortForm, 'date'>>;
export type ReportDrafts = { date?: string; values: Record<string, Draft> };

export function BurndownReportEditor({
  data,
  controller,
  language,
  onSaveStart,
  writeError,
  drafts,
  setDrafts,
}: {
  data: Burndown;
  controller: ReturnType<typeof useBurndownQueries>;
  language: Language;
  onSaveStart: () => void;
  writeError: unknown;
  drafts: ReportDrafts;
  setDrafts: Dispatch<SetStateAction<ReportDrafts>>;
}) {
  const copy = burndownCopy[language];
  const apiCopy = burndownApiCopy[language];
  const { start_date: minDate, end_date: maxDate } = data.sprint;
  const date =
    drafts.date ?? (data.today < minDate ? minDate : data.today > maxDate ? maxDate : data.today);
  function setDate(date: string) {
    setDrafts((previous) => ({ ...previous, date }));
  }
  const [invalidDate, setInvalidDate] = useState<string | null>(null);
  const { base, ownMemberId, writer, save } = controller;
  const report = data.entries.find(
    (entry) => entry.member_id === ownMemberId && entry.report_date === date,
  );
  const saved = reportForm(date, report);
  const form = { ...saved, ...drafts.values[date] };
  const unavailable = ownMemberId === undefined || base.isError;
  const validDate = date >= minDate && date <= maxDate;
  const canEdit = data.can_edit && !unavailable;

  function submit() {
    const payload = reportInput.safeParse(reportChanges(form, saved));
    if (!payload.success || !validDate) {
      setInvalidDate(date);
      return;
    }
    onSaveStart();
    void save(payload.data).then((ok) => {
      if (!ok) return;
      setDrafts((previous) => {
        const values = { ...previous.values };
        delete values[date];
        return { ...previous, values };
      });
    });
  }

  return (
    <BurndownDailyEffort
      copy={copy}
      language={language}
      minDate={minDate}
      maxDate={maxDate}
      canEdit={canEdit}
      canSubmit={validDate}
      hasExistingRecord={Boolean(report)}
      form={form}
      onDateChange={setDate}
      onFormChange={(key, value) => {
        if (key === 'date') return;
        setInvalidDate(null);
        setDrafts((previous) => ({
          ...previous,
          date,
          values: { ...previous.values, [date]: { ...previous.values[date], [key]: value } },
        }));
      }}
      onSave={() => {
        submit();
        return 'saved';
      }}
      server={{
        busy: writer.busy,
        unavailable,
        readOnly: !data.can_edit,
        dateControl: (
          <DateOnlyPicker
            labelAbove
            value={date}
            label={copy.cycleDay}
            language={language}
            onChange={setDate}
            min={minDate}
            max={maxDate}
          />
        ),
        feedback: (
          <>
            <SprintRequestError language={language} error={writeError} />
            {data.can_edit && unavailable && (
              <SprintRequestError
                language={language}
                error={base.error}
                message={apiCopy.ownUnavailable}
                onRetry={() => {
                  void base.refetch();
                }}
              />
            )}
            {(invalidDate === date || (date && !validDate)) && (
              <SprintRequestError language={language} error={null} message={apiCopy.invalid} />
            )}
          </>
        ),
      }}
    />
  );
}
