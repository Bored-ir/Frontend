import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';

import { cn } from '../../lib/cn';
import { glassFieldClass, glassPanelStrongClass, type UiSurface } from '../glass';
import { useAnchoredPanel } from '../overlays/useAnchoredPanel';
import { OverlayPortal } from '../overlays/OverlayPortal';
import { usePopup } from '../overlays/usePopup';
import {
  AlertIcon,
  CheckIcon,
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  SearchIcon,
  UploadIcon,
} from './icons';

export type FieldTone = 'default' | 'error' | 'success';

/** Density is retained for callers; fields are 398×44. */
export type FieldDensity = 'kit' | 'auth';

type FieldShellProps = {
  id?: string | undefined;
  label?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
  tone?: FieldTone | undefined;
  density?: FieldDensity | undefined;
  surface?: UiSurface | undefined;
  className?: string | undefined;
  controlClassName?: string | undefined;
  children: ReactNode;
  trailing?: ReactNode | undefined;
  leading?: ReactNode | undefined;
};

function FieldShell({
  id,
  label,
  hint,
  error,
  tone = 'default',
  surface = 'solid',
  className,
  controlClassName,
  children,
  trailing,
  leading,
}: FieldShellProps) {
  const resolvedTone: FieldTone = error ? 'error' : tone;
  const message = error ?? hint;
  const isGlass = surface === 'glass';

  return (
    <div className={cn('flex w-full max-w-field flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="text-sm font-medium text-text">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          'flex h-field w-full items-center gap-2 rounded-control px-field-px transition-colors',
          isGlass
            ? glassFieldClass
            : 'border bg-bg focus-within:border-primary focus-within:shadow-focus',
          resolvedTone === 'default' && (isGlass ? 'border-glass-border' : 'border-border'),
          resolvedTone === 'error' && 'border-danger',
          resolvedTone === 'success' && 'border-success',
          controlClassName,
        )}
      >
        {leading}
        {children}
        {trailing}
        {resolvedTone === 'success' ? (
          <CheckIcon className="size-4 shrink-0 text-success-foreground" />
        ) : null}
        {resolvedTone === 'error' ? (
          <AlertIcon className="size-4 shrink-0 text-danger-foreground" />
        ) : null}
      </div>
      {message ? (
        <p
          id={id ? `${id}-message` : undefined}
          className={cn(
            'text-xs [overflow-wrap:anywhere]',
            resolvedTone === 'error' ? 'text-danger-foreground' : 'text-text-muted',
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  ref?: Ref<HTMLInputElement>;
  label?: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
  density?: FieldDensity;
  surface?: UiSurface;
  leading?: ReactNode;
  containerClassName?: string;
};

/** Phone field without country/flag/dial-code UI — plain tel input only. */
export type PhoneInputProps = TextInputProps;

export function PhoneInput({ ...props }: PhoneInputProps) {
  return (
    <TextInput {...props} type="tel" inputMode="tel" autoComplete={props.autoComplete ?? 'tel'} />
  );
}

export function TextInput({
  id,
  label,
  hint,
  error,
  tone,
  density = 'kit',
  surface = 'solid',
  leading,
  className,
  containerClassName,
  disabled,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      tone={tone}
      density={density}
      surface={surface}
      leading={leading}
      className={containerClassName}
    >
      <input
        id={fieldId}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-message` : undefined}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent text-control text-text outline-none',
          'placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
}

export type PasswordInputProps = TextInputProps;

export function PasswordInput({
  id,
  label,
  hint,
  error,
  tone,
  density = 'kit',
  surface = 'solid',
  leading,
  className,
  containerClassName,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      tone={tone}
      density={density}
      surface={surface}
      leading={leading}
      className={containerClassName}
      trailing={
        <button
          type="button"
          className="rounded-sm p-1 text-text-muted hover:text-text"
          aria-label={visible ? 'Hide password' : 'Show password'}
          disabled={props.disabled}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
        </button>
      }
    >
      <input
        {...props}
        id={fieldId}
        type={visible ? 'text' : 'password'}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-message` : undefined}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent text-control text-text outline-none',
          'placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
      />
    </FieldShell>
  );
}

export type SearchInputProps = TextInputProps & { trailing?: ReactNode };

export function SearchInput({
  id,
  label,
  hint,
  error,
  tone,
  density = 'kit',
  surface = 'solid',
  className,
  containerClassName,
  trailing,
  ...props
}: SearchInputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      tone={tone}
      density={density}
      surface={surface}
      className={containerClassName}
      leading={<SearchIcon className="size-4 shrink-0 text-text-muted" />}
      trailing={trailing}
    >
      <input
        {...props}
        id={fieldId}
        type="search"
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-message` : undefined}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent text-control text-text outline-none',
          'placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
      />
    </FieldShell>
  );
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: Ref<HTMLTextAreaElement>;
  label?: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
  surface?: UiSurface;
  containerClassName?: string;
};

export function Textarea({
  id,
  label,
  hint,
  error,
  tone,
  surface = 'solid',
  className,
  containerClassName,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const resolvedTone: FieldTone = error ? 'error' : (tone ?? 'default');
  const message = error ?? hint;
  const isGlass = surface === 'glass';

  return (
    <div className={cn('flex w-full max-w-field flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={fieldId} className="text-sm font-medium text-text">
          {label}
        </label>
      ) : null}
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? `${fieldId}-message` : undefined}
        className={cn(
          'min-h-30 w-full rounded-control px-field-px py-3 text-control text-text outline-none transition-colors',
          'placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-60',
          isGlass
            ? glassFieldClass
            : 'border bg-bg focus-visible:border-primary focus-visible:shadow-focus',
          resolvedTone === 'default' && (isGlass ? 'border-glass-border' : 'border-border'),
          resolvedTone === 'error' && 'border-danger',
          resolvedTone === 'success' && 'border-success',
          className,
        )}
        {...props}
      />
      {message ? (
        <p
          id={`${fieldId}-message`}
          className={cn(
            'text-xs [overflow-wrap:anywhere]',
            resolvedTone === 'error' ? 'text-danger-foreground' : 'text-text-muted',
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export type FileUploadProps = {
  label?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  accept?: string;
  value?: FileList | null;
  onChange?: (files: FileList | null) => void;
  surface?: UiSurface;
  className?: string;
};

export function FileUpload({
  label = 'Upload file',
  hint,
  error,
  disabled,
  accept,
  value,
  onChange,
  surface = 'solid',
  className,
}: FileUploadProps) {
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<FileList | null>(null);
  const displayedFiles = value === undefined ? files : value;
  useEffect(() => {
    if (value !== undefined && !value?.length && inputRef.current) inputRef.current.value = '';
  }, [value, files]);
  const isGlass = surface === 'glass';

  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={fieldId} className="text-sm font-medium text-text">
          {label}
        </label>
      ) : null}
      <label
        htmlFor={fieldId}
        className={cn(
          'flex min-h-field cursor-pointer flex-col items-center justify-center gap-2 rounded-control border border-dashed px-4 py-6 text-center transition-colors',
          'focus-within:shadow-focus',
          isGlass
            ? cn(glassFieldClass, 'border-dashed border-glass-border hover:bg-glass-strong')
            : 'border-border bg-bg hover:bg-surface-2',
          error && 'border-danger',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <UploadIcon className="size-5 text-primary-foreground" />
        <span className="text-control text-text">
          {displayedFiles?.[0]?.name ?? 'Click to choose a file'}
        </span>
        {hint && !error ? (
          <span id={`${fieldId}-message`} className="text-xs text-text-muted">
            {hint}
          </span>
        ) : null}
        <input
          id={fieldId}
          ref={inputRef}
          type="file"
          className="sr-only"
          disabled={disabled}
          accept={accept}
          aria-invalid={!!error}
          aria-describedby={hint || error ? `${fieldId}-message` : undefined}
          onChange={(event) => {
            const files = event.target.files;
            setFiles(files);
            onChange?.(files);
          }}
        />
      </label>
      {error ? (
        <p
          id={`${fieldId}-message`}
          className="text-xs text-danger-foreground [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export type SelectFieldProps = {
  id?: string;
  name?: string;
  label?: string;
  hint?: string;
  error?: string;
  density?: FieldDensity;
  surface?: UiSurface;
  options: Array<{ value: string; label: string }>;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  readOnly?: boolean;
  required?: boolean;
  requiredLabel?: string;
  className?: string;
  controlClassName?: string;
  valueClassName?: string;
  containerClassName?: string;
  /** When set, the menu is a readable list instead of matching the trigger width. */
  menuClassName?: string;
};

export function SelectField({
  id,
  name,
  label,
  hint,
  error,
  density = 'kit',
  surface = 'solid',
  options,
  value,
  defaultValue,
  disabled,
  onValueChange,
  readOnly,
  required,
  requiredLabel = 'Required',
  className,
  controlClassName,
  valueClassName,
  containerClassName,
  menuClassName,
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? options[0]?.value ?? '');
  const selectedValue = isControlled ? value : uncontrolled;
  const selectedLabel =
    options.find((option) => option.value === selectedValue)?.label ?? selectedValue;
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, '[aria-selected="true"]');

  function selectValue(next: string) {
    if (disabled || readOnly) return;
    if (!isControlled) setUncontrolled(next);
    onValueChange?.(next);
    popup.close();
  }

  return (
    <div ref={rootRef} className={cn('w-full max-w-field', containerClassName)}>
      <FieldShell
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        density={density}
        surface={surface}
        controlClassName={controlClassName}
      >
        <button
          id={fieldId}
          type="button"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [error || hint ? `${fieldId}-message` : '', required ? `${fieldId}-required` : '']
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-disabled={readOnly || undefined}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          className={cn(
            'flex min-w-0 flex-1 items-center justify-between gap-2 border-0 bg-transparent text-start text-control text-text outline-none',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          onClick={() => {
            if (!readOnly) setOpen((current) => !current);
          }}
          onKeyDown={(event) => {
            if (!readOnly && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
              event.preventDefault();
              setOpen(true);
            }
          }}
        >
          <span className={cn(valueClassName ?? 'truncate')}>{selectedLabel}</span>
          <ChevronDownIcon className="size-4 shrink-0 text-text-muted" />
        </button>
        {name ? (
          <input type="hidden" name={name} value={selectedValue} disabled={disabled} />
        ) : null}
      </FieldShell>
      {required ? (
        <span id={`${fieldId}-required`} className="sr-only">
          {requiredLabel}
        </span>
      ) : null}
      {open && typeof document !== 'undefined' ? (
        <OverlayPortal>
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={fieldId}
            onKeyDown={(event) => {
              popup.onKeyDown(event);
              const entries = [
                ...(panelRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []),
              ];
              const index = entries.findIndex((entry) => entry === document.activeElement);
              let next: number | undefined;
              if (event.key === 'ArrowDown') next = (index + 1) % entries.length;
              if (event.key === 'ArrowUp') next = (index - 1 + entries.length) % entries.length;
              if (event.key === 'Home') next = 0;
              if (event.key === 'End') next = entries.length - 1;
              if (event.key.length === 1 && event.key !== ' ') {
                next = entries.findIndex(
                  (entry, i) =>
                    i > index &&
                    entry.textContent
                      ?.toLocaleLowerCase()
                      .startsWith(event.key.toLocaleLowerCase()),
                );
                if (next < 0)
                  next = entries.findIndex((entry) =>
                    entry.textContent
                      ?.toLocaleLowerCase()
                      .startsWith(event.key.toLocaleLowerCase()),
                  );
              }
              if (next !== undefined) {
                event.preventDefault();
                entries[next]?.focus();
              }
            }}
            style={
              menuClassName
                ? {
                    ...panelStyle,
                    width: 'max-content',
                    minWidth: 'max(12.5rem, var(--anchor-width))',
                    maxWidth: 'min(18rem, 85vw)',
                  }
                : { ...panelStyle, width: 'var(--anchor-width)' }
            }
            className={cn(
              'max-h-56 overflow-auto rounded-control border py-1',
              surface === 'glass' ? glassPanelStrongClass : 'border-border bg-surface shadow-md',
              menuClassName,
            )}
          >
            {options.map((option) => {
              const selected = option.value === selectedValue;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  disabled={disabled || readOnly}
                  aria-selected={selected}
                  tabIndex={-1}
                  className={cn(
                    'flex w-full text-start text-control text-text transition-colors',
                    'hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none',
                    menuClassName ? 'items-center gap-2 rounded-md px-3 py-2' : 'px-4 py-2.5',
                    selected && 'bg-primary-soft font-medium text-primary-foreground',
                  )}
                  onClick={() => selectValue(option.value)}
                >
                  {menuClassName ? (
                    <>
                      <span className="min-w-0 flex-1">{option.label}</span>
                      {selected ? <CheckIcon className="size-4 shrink-0 text-primary" /> : null}
                    </>
                  ) : (
                    option.label
                  )}
                </button>
              );
            })}
          </div>
        </OverlayPortal>
      ) : null}
    </div>
  );
}
