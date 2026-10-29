import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';

import { cn } from '../../lib/cn';
import { AlertIcon, CheckIcon, EyeIcon, EyeOffIcon, SearchIcon, UploadIcon } from './icons';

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
  className?: string | undefined;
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
  className,
  children,
  trailing,
  leading,
}: FieldShellProps) {
  const resolvedTone: FieldTone = error ? 'error' : tone;
  const message = error ?? hint;

  return (
    <div className={cn('flex w-full max-w-field flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="text-sm font-medium text-text">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          'flex h-field w-full items-center gap-2 rounded-control border bg-bg px-field-px transition-colors',
          'focus-within:border-primary focus-within:shadow-focus',
          resolvedTone === 'default' && 'border-border',
          resolvedTone === 'error' && 'border-danger',
          resolvedTone === 'success' && 'border-success',
        )}
      >
        {leading}
        {children}
        {trailing}
        {resolvedTone === 'success' ? <CheckIcon className="size-4 shrink-0 text-success" /> : null}
        {resolvedTone === 'error' ? <AlertIcon className="size-4 shrink-0 text-danger" /> : null}
      </div>
      {message ? (
        <p
          id={id ? `${id}-message` : undefined}
          className={cn(
            'text-xs [overflow-wrap:anywhere]',
            resolvedTone === 'error' ? 'text-danger' : 'text-text-muted',
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
  density?: FieldDensity;
  containerClassName?: string;
};

/** Phone field without country/flag/dial-code UI — plain tel input only. */
export type PhoneInputProps = TextInputProps;

export function PhoneInput({ ...props }: PhoneInputProps) {
  return (
    <TextInput
      {...props}
      type="tel"
      inputMode="tel"
      autoComplete={props.autoComplete ?? 'tel'}
    />
  );
}

export function TextInput({
  id,
  label,
  hint,
  error,
  tone,
  density = 'kit',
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
      className={containerClassName}
      trailing={
        <button
          type="button"
          className="rounded-sm p-1 text-text-muted hover:text-text"
          aria-label={visible ? 'Hide password' : 'Show password'}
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

export type SearchInputProps = TextInputProps;

export function SearchInput({
  id,
  label,
  hint,
  error,
  tone,
  density = 'kit',
  className,
  containerClassName,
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
      className={containerClassName}
      leading={<SearchIcon className="size-4 shrink-0 text-text-muted" />}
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
  label?: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
  containerClassName?: string;
};

export function Textarea({
  id,
  label,
  hint,
  error,
  tone,
  className,
  containerClassName,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const resolvedTone: FieldTone = error ? 'error' : (tone ?? 'default');
  const message = error ?? hint;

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
          'min-h-30 w-full rounded-control border bg-bg px-field-px py-3 text-control text-text outline-none transition-colors',
          'placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-60',
          'focus-visible:border-primary focus-visible:shadow-focus',
          resolvedTone === 'default' && 'border-border',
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
            resolvedTone === 'error' ? 'text-danger' : 'text-text-muted',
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
  className?: string;
};

export function FileUpload({
  label = 'Upload file',
  hint,
  error,
  disabled,
  accept,
  onChange,
  className,
}: FileUploadProps) {
  const fieldId = useId();
  const [fileName, setFileName] = useState<string | null>(null);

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
          'flex min-h-field cursor-pointer flex-col items-center justify-center gap-2 rounded-control border border-dashed border-border bg-bg px-4 py-6 text-center transition-colors',
          'hover:bg-surface-2 focus-within:shadow-focus',
          error && 'border-danger',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <UploadIcon className="size-5 text-primary" />
        <span className="text-control text-text">
          {fileName ?? 'Click to upload or drop a file'}
        </span>
        {hint && !error ? <span className="text-xs text-text-muted">{hint}</span> : null}
        <input
          id={fieldId}
          type="file"
          className="sr-only"
          disabled={disabled}
          accept={accept}
          onChange={(event) => {
            const files = event.target.files;
            setFileName(files?.[0]?.name ?? null);
            onChange?.(files);
          }}
        />
      </label>
      {error ? <p className="text-xs text-danger [overflow-wrap:anywhere]">{error}</p> : null}
    </div>
  );
}

export type SelectFieldProps = Omit<InputHTMLAttributes<HTMLSelectElement>, 'size'> & {
  label?: string;
  hint?: string;
  error?: string;
  density?: FieldDensity;
  options: Array<{ value: string; label: string }>;
  containerClassName?: string;
};

export function SelectField({
  id,
  label,
  hint,
  error,
  density = 'kit',
  options,
  className,
  containerClassName,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      density={density}
      className={containerClassName}
    >
      <select
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'min-w-0 flex-1 appearance-none border-0 bg-transparent pe-6 text-control text-text outline-none',
          'disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236b5e56' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.15rem center',
        }}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
