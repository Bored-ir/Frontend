import { useId, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import type { Language } from '../../../shared/config/locale';
import { parseEntityId } from '../../../shared/hooks/usePathname';
import { normalizeDigits } from '../../../shared/lib/normalize-digits';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { DateOnlyPicker } from '../../../shared/ui/overlays/DateOnlyPicker';
import { Button } from '../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import type { Retro, RetroSettings } from '../api/retrospective-schemas';
import { retroApiCopy, translations } from '../lib/translations';
import { RetrospectiveModal } from './RetrospectiveModal';

export type RetroPerson = {
  id: number;
  name: string;
  avatarColor?: string;
  avatarTextColor?: string;
};

export function RetrospectiveSettingsDialog({
  retro,
  sprint,
  people,
  rosterError,
  retryRoster,
  language,
  busy,
  error,
  onClose,
  onSave,
  onDelete,
  canSave,
}: {
  retro: Retro | undefined;
  sprint: number;
  people: RetroPerson[];
  rosterError: unknown;
  retryRoster: () => void;
  language: Language;
  busy: boolean;
  error: unknown;
  onClose: () => void;
  onDelete?: (() => void) | undefined;
  onSave: (patch: RetroSettings) => void;
  canSave: boolean;
}) {
  const copy = retroApiCopy[language];
  const common = translations[language];
  const formId = useId();
  const [title, setTitle] = useState(retro?.title ?? '');
  const [summary, setSummary] = useState(retro?.summary ?? '');
  const [date, setDate] = useState(retro?.sprint_date ?? '');
  const [number, setNumber] = useState(String(sprint));
  const [published, setPublished] = useState(retro?.is_visible ?? false);
  const [editable, setEditable] = useState(retro?.is_editable ?? true);
  const [managers, setManagers] = useState(retro?.list_manager_ids ?? []);
  const [invalid, setInvalid] = useState(false);
  const managerIds = [...new Set([...people.map((person) => person.id), ...managers])];

  function save() {
    const sprintNumber = parseEntityId(normalizeDigits(number).trim());
    if (sprintNumber === null) {
      setInvalid(true);
      return;
    }
    const patch: RetroSettings = {};
    if (!retro || title !== retro.title) patch.title = title;
    if (!retro || summary !== retro.summary) patch.summary = summary;
    if (!retro || published !== retro.is_visible) patch.is_visible = published;
    if (!retro || editable !== retro.is_editable) patch.is_editable = editable;
    if (retro && sprintNumber !== retro.sprint_number) patch.sprint_number = sprintNumber;
    if (retro ? (date || null) !== retro.sprint_date : date !== '')
      patch.sprint_date = date || null;
    if (
      retro
        ? managers.length !== retro.list_manager_ids.length ||
          managers.some((id) => !retro.list_manager_ids.includes(id))
        : managers.length > 0
    )
      patch.list_manager_ids = managers;
    if (Object.keys(patch).length) onSave(patch);
    else onClose();
  }

  return (
    <RetrospectiveModal
      open
      title={retro ? copy.settings : copy.create}
      onClose={onClose}
      closeLabel={common.close}
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          {onDelete && (
            <Button variant="danger" className="me-auto" disabled={busy} onClick={onDelete}>
              {copy.deleteRetro}
            </Button>
          )}
          <Button type="submit" form={formId} disabled={busy || !canSave}>
            {retro ? common.save : copy.create}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave && !busy) save();
        }}
      >
        <fieldset className="grid min-w-0 gap-3" disabled={busy}>
          <TextInput
            label={copy.title}
            containerClassName="max-w-none"
            dir="auto"
            maxLength={255}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Textarea
            label={copy.summary}
            containerClassName="max-w-none"
            dir="auto"
            rows={2}
            className="retro-list-textarea"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
            <TextInput
              label={copy.sprintNumber}
              containerClassName="max-w-none"
              dir="ltr"
              inputMode="numeric"
              value={number}
              disabled={!retro}
              onChange={(event) => {
                setInvalid(false);
                setNumber(event.target.value);
              }}
            />
            <DateOnlyPicker
              language={language}
              label={copy.sprintDate}
              value={date}
              onChange={setDate}
              disabled={busy}
              labelAbove
            />
          </div>
          <Checkbox
            label={copy.visible}
            checked={published}
            onChange={(event) => setPublished(event.target.checked)}
          />
          <Checkbox
            label={copy.editable}
            checked={editable}
            onChange={(event) => setEditable(event.target.checked)}
          />
          <fieldset className="min-w-0 rounded-control border border-border p-2">
            <legend className="px-1 text-sm font-medium">{copy.managers}</legend>
            <SprintRequestError language={language} error={rosterError} onRetry={retryRoster} />
            <div className="grid grid-cols-1 items-start gap-x-2 sm:grid-cols-2">
              {managerIds.map((id) => (
                <Checkbox
                  key={id}
                  label={people.find((person) => person.id === id)?.name ?? String(id)}
                  className="min-h-10 min-w-0 rounded-control px-2 py-1.5 wrap-anywhere hover:bg-surface-2"
                  checked={managers.includes(id)}
                  onChange={(event) =>
                    setManagers((previous) =>
                      event.target.checked
                        ? [...previous, id]
                        : previous.filter((item) => item !== id),
                    )
                  }
                />
              ))}
            </div>
          </fieldset>
        </fieldset>
        <SprintRequestError
          language={language}
          error={error}
          {...(invalid
            ? { message: common.required }
            : !retro &&
                error instanceof ApiError &&
                error.status === 400 &&
                'sprint_number' in (error.body ?? {})
              ? { message: copy.duplicateRetro }
              : {})}
        />
      </form>
    </RetrospectiveModal>
  );
}
