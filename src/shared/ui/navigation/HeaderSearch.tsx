import { useId, useState } from 'react';
import { Button } from '../primitives/Button';
import { SearchInput } from '../primitives/Input';
import { SearchIcon } from '../primitives/icons';
import type { HeaderLanguage } from './header-types';

export function HeaderSearch({
  language,
  surface,
  onSearch,
}: {
  language: HeaderLanguage;
  surface: 'solid' | 'glass';
  onSearch?: (query: string) => void;
}) {
  const persian = language === 'fa';
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const placeholder = persian ? 'جست‌وجو...' : 'Search...';

  return (
    <div className="header-search" dir={persian ? 'rtl' : 'ltr'} data-open={open}>
      <div className="header-search__field">
        <SearchInput
          aria-label={persian ? 'جست‌وجو' : 'Search'}
          placeholder={placeholder}
          onChange={(event) => onSearch?.(event.currentTarget.value)}
          className="header-search__input"
        />
      </div>
      <Button
        className="header-search__toggle"
        variant="ghost"
        size="icon"
        surface={surface}
        aria-label={
          open
            ? persian
              ? 'بستن جست‌وجو'
              : 'Close search'
            : persian
              ? 'باز کردن جست‌وجو'
              : 'Open search'
        }
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <SearchIcon className="size-5" />
      </Button>
      <div className="header-search__mobile-panel" id={panelId} hidden={!open}>
        <SearchInput
          aria-label={persian ? 'جست‌وجو' : 'Search'}
          placeholder={placeholder}
          onChange={(event) => onSearch?.(event.currentTarget.value)}
          className="header-search__input"
          autoFocus={open}
        />
      </div>
    </div>
  );
}
