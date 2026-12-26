import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { useId, useRef, useState } from 'react';
import { tr } from '../../../shared/config/locale';
import { parseEntityId } from '../../../shared/hooks/usePathname';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../shared/ui/overlays/usePopup';
import { ChevronLeftIcon, ChevronRightIcon, CheckIcon } from '../../../shared/ui/primitives/icons';
import type { BoardLocale } from '../types/board-types';
import type { SprintSidebarSelection } from './SprintBoardNavigation';
import { sprintStatus } from '../lib/sprint-timing';
export function GlobalSprintSelector({
  sprint,
  compact = false,
  locale,
}: {
  compact?: boolean;
  sprint: SprintSidebarSelection;
  locale: BoardLocale;
}) {
  const { number, currentNumber: current, onChange } = sprint;
  const attempt = useRef(0);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const style = useAnchoredPanel(open, root, panel);
  const popup = usePopup(open, root, panel, setOpen, 'input');
  const id = useId();
  const select = tr(locale, 'Select sprint', 'انتخاب اسپرینت');
  const format = new Intl.NumberFormat(locale, { useGrouping: false });
  const label = (n: number) => tr(locale, 'Sprint', 'اسپرینت') + ' ' + format.format(n);
  const status = sprintStatus(locale, number, current);
  const previous = tr(locale, 'Previous sprint', 'اسپرینت قبلی');
  const next = tr(locale, 'Next sprint', 'اسپرینت بعدی');
  const recent = Array.from({ length: Math.min(6, current ?? 0) }, (_, i) => (current ?? 0) - i);
  if (number && !recent.includes(number)) recent.push(number);
  const previousButton = (
    <Tooltip content={previous}>
      <button
        aria-label={previous}
        disabled={!number || number <= 1 || !current}
        onClick={() => number && choose(number - 1)}
      >
        {locale === 'fa' ? <ChevronRightIcon /> : <ChevronLeftIcon />}
      </button>
    </Tooltip>
  );
  const nextButton = (
    <Tooltip content={next}>
      <button
        aria-label={next}
        disabled={!number || !current || number >= current}
        onClick={() => number && choose(number + 1)}
      >
        {locale === 'fa' ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      </button>
    </Tooltip>
  );
  function choose(n: number) {
    if (n !== number) onChange?.(n);
    popup.close();
  }
  return (
    <div className="sprint-picker" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
      {!compact && previousButton}
      <div ref={root} className="min-w-0">
        <button
          aria-label={[select, sprint.boardName, number && label(number), status]
            .filter(Boolean)
            .join(' · ')}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => {
            setFailed(false);
            setOpen(!open);
          }}
        >
          {compact ? (
            <bdi className="truncate">{number ? format.format(number) : '—'}</bdi>
          ) : (
            <span className="min-w-0 font-medium">
              <span className="block truncate">{number ? label(number) : select}</span>
              <small className="block truncate text-xs font-normal text-text-muted">{status}</small>
            </span>
          )}
        </button>
        {open && (
          <OverlayPortal>
            <div
              role="dialog"
              aria-label={select}
              ref={panel}
              id={id}
              style={style}
              className="sprint-options grid w-88 gap-1 rounded-card border border-border bg-surface p-3 text-sm text-text shadow-md"
            >
              {compact && (
                <div className="flex items-center justify-between">
                  {previousButton}
                  <span>{number ? label(number) : select}</span>
                  {nextButton}
                </div>
              )}
              <form
                className="mb-1 flex gap-3 border-b border-border pb-3"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const input = event.currentTarget.elements.namedItem('sprint');
                  if (!(input instanceof HTMLInputElement)) return;
                  const value = parseEntityId(
                    input.value
                      .trim()
                      .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) % 16)),
                  );
                  if (!value || (current && value > current)) {
                    input.setCustomValidity(
                      tr(
                        locale,
                        'Enter an available sprint number',
                        'شمارهٔ اسپرینت معتبر وارد کنید',
                      ),
                    );
                    input.reportValidity();
                    return;
                  }
                  const request = ++attempt.current;
                  const destination = window.location.href;
                  const valid = await sprint.validate?.(value).catch(() => false);
                  if (
                    !input.isConnected ||
                    request !== attempt.current ||
                    destination !== window.location.href
                  )
                    return;
                  if (valid === false) {
                    setFailed(true);
                    return;
                  }
                  choose(value);
                }}
              >
                <input
                  name="sprint"
                  inputMode="numeric"
                  required
                  aria-label={tr(locale, 'Sprint number', 'شمارهٔ اسپرینت')}
                  placeholder={tr(locale, 'Sprint number', 'شمارهٔ اسپرینت')}
                  className="min-w-0 flex-1 rounded-control border border-border bg-surface-2 px-3"
                  onInput={(event) => {
                    setFailed(false);
                    attempt.current++;
                    event.currentTarget.setCustomValidity('');
                  }}
                />
                <button className="bg-primary-soft font-medium">
                  {tr(locale, 'View sprint', 'نمایش اسپرینت')}
                </button>
              </form>
              {failed && (
                <p role="alert">
                  {tr(
                    locale,
                    'Unable to verify sprint. Try again.',
                    'تأیید اسپرینت ناموفق بود. دوباره تلاش کنید.',
                  )}
                </p>
              )}
              {current && number !== current && (
                <button
                  className="w-full bg-primary-soft font-semibold"
                  onClick={() => choose(current)}
                >
                  {tr(locale, 'Return to current sprint', 'بازگشت به اسپرینت جاری')}
                </button>
              )}
              {recent.map((n) => (
                <button
                  key={n}
                  className="w-full"
                  aria-label={[label(n), sprintStatus(locale, n, current)].join(' ').trim()}
                  aria-pressed={number === n}
                  onClick={() => choose(n)}
                >
                  {label(n)}
                  <small className="ms-auto text-xs text-text-muted">
                    {sprintStatus(locale, n, current)}
                  </small>
                  {number === n && <CheckIcon />}
                </button>
              ))}
            </div>
          </OverlayPortal>
        )}
      </div>
      {!compact && nextButton}
    </div>
  );
}
