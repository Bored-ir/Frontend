import { entityIconOptions, type EntityIconId } from './entity-icon-registry';
import { EntityAccentIcon } from './EntityAccentIcon';
import { tr, type Language } from '../../config/locale';
export function EntityIconPicker({
  value,
  onChange,
  language,
}: {
  value: EntityIconId;
  onChange: (id: EntityIconId) => void;
  language: Language;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold">{tr(language, 'ACCENT ICON', 'آیکون')}</legend>
      <div className="grid grid-cols-5 gap-1 sm:grid-cols-10">
        {entityIconOptions.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-label={`${label} ${tr(language, 'icon', 'آیکون')}`}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`flex min-h-11 items-center justify-center rounded-md focus-visible:outline-none focus-visible:shadow-focus ${value === id ? 'ring-2 ring-primary' : 'hover:bg-surface-2'}`}
          >
            <EntityAccentIcon iconId={id} size="row" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
