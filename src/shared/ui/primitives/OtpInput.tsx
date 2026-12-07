import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import type { Language } from '../../config/locale';
import { uiKitSizes } from '../../config/ui-kit-sizes';
import { cn } from '../../lib/cn';
import { normalizeDigits, toPersianDigits } from '../../lib/normalize-digits';
import { glassFieldClass, type UiSurface } from '../glass';

export type OtpInputProps = {
  length?: number;
  /** ASCII digits with spaces for empty interior slots; trailing spaces are omitted. */
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
  surface?: UiSurface;
  /** When `fa`, slots show Persian numerals while the value stays ASCII. */
  language?: Language;
  className?: string;
};
export function OtpInput({
  length = uiKitSizes.otpLength,
  value,
  onChange,
  label = 'One-time code',
  disabled,
  surface = 'solid',
  language = 'en',
  className,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) =>
    /\d/.test(value[i] ?? '') ? (value[i] ?? '') : '',
  );
  const displayDigit = (digit: string) =>
    digit && language === 'fa' ? toPersianDigits(digit) : digit;
  function write(index: number, text: string) {
    const next = digits.slice();
    if (!text) next[index] = '';
    else
      for (let i = 0; i < text.length && index + i < length; i++) next[index + i] = text[i] ?? '';
    onChange(
      next
        .map((digit) => digit || ' ')
        .join('')
        .trimEnd(),
    );
  }
  function keyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      const target = event.key === 'Backspace' && !digits[index] ? Math.max(0, index - 1) : index;
      write(target, '');
      refs.current[target]?.focus();
    }
    const next =
      event.key === 'ArrowLeft'
        ? index - 1
        : event.key === 'ArrowRight'
          ? index + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? length - 1
              : undefined;
    if (next !== undefined) {
      event.preventDefault();
      refs.current[next]?.focus();
    }
  }
  function paste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const text = normalizeDigits(event.clipboardData.getData('text'))
      .replace(/\D/g, '')
      .slice(0, length - index);
    if (text) {
      write(index, text);
      refs.current[Math.min(index + text.length, length - 1)]?.focus();
    }
  }
  return (
    <fieldset disabled={disabled} className={cn('min-w-0 space-y-2 border-0 p-0', className)}>
      <legend className="text-sm font-medium text-text">{label}</legend>
      <div className="flex flex-wrap gap-2" dir="ltr">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              refs.current[index] = node;
            }}
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={displayDigit(digit)}
            lang={language}
            disabled={disabled}
            aria-label={'Digit ' + (index + 1) + ' of ' + length}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => {
              const text = normalizeDigits(event.target.value).replace(/\D/g, '').slice(-length);
              if (event.target.value && !text) return;
              write(index, text);
              if (text) refs.current[Math.min(index + text.length, length - 1)]?.focus();
            }}
            onKeyDown={(event) => keyDown(index, event)}
            onPaste={(event) => paste(index, event)}
            className={cn(
              'h-otp-h w-otp-w rounded-control text-center text-control font-semibold text-text focus-visible:border-primary focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60',
              surface === 'glass' ? glassFieldClass : 'border border-border bg-bg',
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}
