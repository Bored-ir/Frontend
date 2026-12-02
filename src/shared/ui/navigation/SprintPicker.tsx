import { useState } from 'react';
import { tr, type Language } from '../../config/locale';
import { parseEntityId } from '../../hooks/usePathname';
import { normalizeDigits } from '../../lib/normalize-digits';
import { Button } from '../primitives/Button';
import { TextInput } from '../primitives/Input';
import { ChevronDownIcon } from '../primitives/icons';
import { DropdownMenu } from '../overlays/DropdownMenu';
import { Modal } from '../overlays/Modal';

export type SprintSelection = {
  number: number | undefined;
  current: number | undefined;
  onChange: (number: number) => void;
};

export function SprintPicker({
  selection,
  language,
}: {
  selection: SprintSelection;
  language: Language;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const parsed = parseEntityId(normalizeDigits(draft).trim());
  const label = tr(language, 'Sprint', 'اسپرینت');
  const pickerLabel = tr(language, 'Select sprint', 'انتخاب اسپرینت');
  const formatter = new Intl.NumberFormat(language, { useGrouping: false });
  const sprintLabel = (number: number) => `${label} ${formatter.format(number)}`;
  const recent = Array.from(
    { length: Math.min(selection.current ?? 0, 6) },
    (_, index) => (selection.current ?? 0) - index,
  );
  const options = [...new Set([selection.number, ...recent])]
    .filter((number) => number !== undefined)
    .sort((a, b) => b - a);

  return (
    <>
      <DropdownMenu
        label={label}
        trigger={
          <Button variant="outline" surface="glass" className="min-h-11">
            {selection.number ? sprintLabel(selection.number) : pickerLabel}
            <ChevronDownIcon />
          </Button>
        }
        items={[
          ...options.map((number) => ({
            id: String(number),
            label: sprintLabel(number),
            checked: selection.number === number,
            onSelect: () => selection.onChange(number),
          })),
          {
            id: 'other',
            label: tr(language, 'Other sprint…', 'اسپرینت دیگر…'),
            onSelect: () => {
              setDraft(selection.number?.toString() ?? '');
              setEditing(true);
            },
          },
        ]}
      />
      <Modal
        title={pickerLabel}
        closeLabel={tr(language, 'Close', 'بستن')}
        open={editing}
        onClose={() => setEditing(false)}
      >
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (parsed === null) return;
            setEditing(false);
            selection.onChange(parsed);
          }}
        >
          <TextInput
            label={tr(language, 'Sprint number', 'شمارهٔ اسپرینت')}
            inputMode="numeric"
            dir="ltr"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" disabled={parsed === null}>
            {tr(language, 'View sprint', 'نمایش اسپرینت')}
          </Button>
        </form>
      </Modal>
    </>
  );
}
