import { useState } from 'react';
import type { Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { DateOnlyPicker } from '../../../shared/ui/overlays/DateOnlyPicker';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { burndownFilters, type Burndown, type BurndownFilters } from '../api/burndown-schemas';
import { burndownApiCopy, burndownCopy } from '../lib/translations';

export function BurndownReportFilters({
  members,
  language,
  referenceDate,
  onApply,
}: {
  members: Burndown['members'];
  language: Language;
  referenceDate: string;
  onApply: (filters: BurndownFilters) => void;
}) {
  const copy = burndownCopy[language];
  const apiCopy = burndownApiCopy[language];
  const [member, setMember] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [invalid, setInvalid] = useState(false);

  return (
    <form
      className="burndown-report-filters flex min-w-0 flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const result = burndownFilters.safeParse({
          ...(member ? { member_id: Number(member) } : {}),
          ...(from ? { date_from: from } : {}),
          ...(to ? { date_to: to } : {}),
        });
        if (!result.success) {
          setInvalid(true);
          return;
        }
        setInvalid(false);
        onApply(result.data);
      }}
    >
      <SelectField
        label={copy.filterMember}
        surface="glass"
        value={member}
        onValueChange={setMember}
        containerClassName="burndown-report-filters__member min-w-36 max-w-full"
        options={[
          { value: '', label: copy.allMembers },
          ...members.map(({ id, display_name }) => ({
            value: String(id),
            label: display_name,
          })),
        ]}
      />
      <DateOnlyPicker
        label={apiCopy.start}
        value={from}
        onChange={setFrom}
        language={language}
        referenceDate={referenceDate}
      />
      <DateOnlyPicker
        label={apiCopy.end}
        value={to}
        onChange={setTo}
        language={language}
        referenceDate={referenceDate}
      />
      <Button type="submit" size="sm" className="min-h-11">
        {apiCopy.apply}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-11"
        onClick={() => {
          setMember('');
          setFrom('');
          setTo('');
          setInvalid(false);
          onApply({});
        }}
      >
        {apiCopy.clear}
      </Button>
      {invalid && <SprintRequestError language={language} error={null} message={apiCopy.range} />}
    </form>
  );
}
