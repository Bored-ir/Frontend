import { useId, useRef, useState } from 'react';
import { formatDateOnly, formatDateOnlyRange, type Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { DateOnlyPicker } from '../../../shared/ui/overlays/DateOnlyPicker';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { OverlayContainer } from '../../../shared/ui/overlays/overlay-context';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../shared/ui/overlays/usePopup';
import { Button } from '../../../shared/ui/primitives/Button';
import { ChevronDownIcon } from '../../../shared/ui/primitives/icons';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { burndownFilters, type Burndown, type BurndownFilters } from '../api/burndown-schemas';
import { burndownApiCopy, burndownCopy } from '../lib/translations';

export function BurndownReportFilters({
  members,
  language,
  dates,
  filters,
  onApply,
}: {
  members: Burndown['members'];
  language: Language;
  dates: Pick<Burndown['sprint'], 'start_date' | 'end_date'>;
  filters: BurndownFilters;
  onApply: (filters: BurndownFilters) => void;
}) {
  const copy = burndownCopy[language];
  const apiCopy = burndownApiCopy[language];
  const { member_id, date_from, date_to } = filters;
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [invalid, setInvalid] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const style = useAnchoredPanel(open, root, panel, 'end');
  const popup = usePopup(open, root, panel, setOpen);
  const memberFilter = member_id === undefined ? {} : { member_id };
  const dateFilters = {
    ...(date_from ? { date_from } : {}),
    ...(date_to ? { date_to } : {}),
  };
  const dateLabel =
    date_from && date_to
      ? formatDateOnlyRange(date_from, date_to, language)
      : date_from
        ? `${apiCopy.start} ${formatDateOnly(date_from, language)}`
        : date_to
          ? `${apiCopy.end} ${formatDateOnly(date_to, language)}`
          : copy.allDates;

  return (
    <div className="burndown-contribution-log__filters grid w-full min-w-0 grid-cols-1 gap-2 sm:ms-auto sm:w-2/3 sm:grid-cols-2">
      <SelectField
        label={copy.filterMember}
        surface="glass"
        value={String(member_id ?? '')}
        onValueChange={(value) => {
          onApply({ ...dateFilters, ...(value ? { member_id: Number(value) } : {}) });
        }}
        containerClassName="burndown-report-filters__member"
        className="text-xs"
        options={[
          { value: '', label: copy.allMembers },
          ...members.map(({ id, display_name }) => ({ value: String(id), label: display_name })),
        ]}
      />
      <div ref={root} className="min-w-0">
        <Button
          variant="outline"
          surface="glass"
          className="min-h-11 w-full text-xs"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={
            dateLabel === copy.allDates ? dateLabel : `${apiCopy.filterDates} · ${dateLabel}`
          }
          onClick={() => {
            setFrom(date_from ?? '');
            setTo(date_to ?? '');
            setInvalid(false);
            setOpen(!open);
          }}
        >
          <span className="flex w-full min-w-0 items-center justify-between gap-2">
            <bdi className="truncate">{dateLabel}</bdi>
            <ChevronDownIcon className="size-4 shrink-0 text-text-muted" />
          </span>
        </Button>
        {open && (
          <OverlayPortal>
            <div
              ref={panel}
              id={panelId}
              role="dialog"
              tabIndex={-1}
              aria-label={apiCopy.filterDates}
              style={style}
              className="w-72 rounded-card border border-border bg-surface p-3 shadow-md"
              onKeyDown={(event) => {
                if (event.key === 'Escape') popup.onKeyDown(event);
              }}
            >
              <OverlayContainer.Provider value={panel}>
                <form
                  className="grid gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const result = burndownFilters.safeParse({
                      ...memberFilter,
                      ...(from ? { date_from: from } : {}),
                      ...(to ? { date_to: to } : {}),
                    });
                    if (!result.success) {
                      setInvalid(true);
                      return;
                    }
                    onApply(result.data);
                    popup.close();
                  }}
                >
                  <DateOnlyPicker
                    label={apiCopy.start}
                    value={from}
                    onChange={setFrom}
                    language={language}
                    referenceDate={dates.start_date}
                    min={dates.start_date}
                    max={dates.end_date}
                  />
                  <DateOnlyPicker
                    label={apiCopy.end}
                    value={to}
                    onChange={setTo}
                    language={language}
                    referenceDate={dates.start_date}
                    min={dates.start_date}
                    max={dates.end_date}
                  />
                  {invalid && (
                    <SprintRequestError language={language} error={null} message={apiCopy.range} />
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" className="min-h-11">
                      {apiCopy.apply}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      onClick={() => {
                        onApply(memberFilter);
                        popup.close();
                      }}
                    >
                      {apiCopy.clearDates}
                    </Button>
                  </div>
                </form>
              </OverlayContainer.Provider>
            </div>
          </OverlayPortal>
        )}
      </div>
    </div>
  );
}
