import { useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

import { uiKitSizes } from '../../config/ui-kit-sizes';
import { cn } from '../../lib/cn';
import { glassFieldClass, type UiSurface } from '../glass';

export type OtpInputProps = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
  surface?: UiSurface;
  className?: string;
};

export function OtpInput({
  length = uiKitSizes.otpLength,
  value,
  onChange,
  label = 'One-time code',
  disabled,
  surface = 'solid',
  className,
}: OtpInputProps) {
  const groupId = useId();
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  function updateAt(index: number, nextChar: string) {
    const chars = digits.slice();
    chars[index] = nextChar;
    onChange(chars.join('').slice(0, length));
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    refs.current[Math.min(pasted.length, length) - 1]?.focus();
  }

  return (
    <fieldset className={cn('flex flex-col gap-2 border-0 p-0', className)}>
      <legend className="text-sm font-medium text-text">{label}</legend>
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby={groupId}>
        <span id={groupId} className="sr-only">
          {label}
        </span>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              refs.current[index] = node;
            }}
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            disabled={disabled}
            aria-label={`Digit ${index + 1} of ${length}`}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, '').slice(-1);
              updateAt(index, next);
              if (next && index < length - 1) refs.current[index + 1]?.focus();
            }}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            className={cn(
              'h-otp-h w-otp-w rounded-control text-center text-control font-semibold text-text',
              'focus-visible:border-primary focus-visible:outline-none focus-visible:shadow-focus',
              'disabled:cursor-not-allowed disabled:opacity-60',
              surface === 'glass'
                ? cn(glassFieldClass, 'border-glass-border')
                : 'border border-border bg-bg',
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}
