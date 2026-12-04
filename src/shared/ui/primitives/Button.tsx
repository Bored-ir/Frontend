import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../lib/cn';
import { glassControlClass, type UiSurface } from '../glass';
import { SpinnerIcon } from './icons';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'ghost' | 'soft' | 'success' | 'danger';

/**
 * Size variants map to distinct Figma components:
 * - `md` — general UI kit control (~38px)
 * - `sm` / `lg` — compact / large kit controls
 * - `icon` — square kit icon control
 * - `auth` — Login / Register / Forgot-password primary CTA (fill × 44px, pill)
 */
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'auth';

const variantClass: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:bg-primary/40',
  secondary:
    'bg-secondary/25 text-primary-foreground hover:bg-secondary/35 active:bg-secondary/45 disabled:opacity-50',
  outline:
    'border border-border bg-transparent text-text hover:bg-surface-2 active:bg-surface-2/80 disabled:opacity-50',
  ghost: 'bg-transparent text-text hover:bg-surface-2 active:bg-surface-2/80 disabled:opacity-50',
  soft: 'bg-soft text-text hover:brightness-95 active:brightness-90 disabled:opacity-50',
  success:
    'bg-success text-on-success hover:brightness-95 active:brightness-90 disabled:opacity-50',
  danger: 'bg-danger text-on-danger hover:brightness-95 active:brightness-90 disabled:opacity-50',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-button-sm gap-1.5 rounded-control px-3 text-xs font-medium',
  md: 'h-button-md gap-2 rounded-control px-control-px text-control font-medium',
  lg: 'h-button-lg gap-2 rounded-control px-6 text-base font-medium',
  icon: 'size-icon-button shrink-0 rounded-control p-0',
  // Auth CTA: 398×44, pill radius, soft elevation
  auth: 'h-field w-full max-w-field gap-2 rounded-full px-6 text-control font-medium shadow-md',
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** `glass` softens outline/ghost/secondary/soft fills for frosted surfaces. Primary stays solid. */
  surface?: UiSurface;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
};

/**
 * Shared kit button. Use `size="auth"` for Login/Register primary actions
 * (width 100% inside the 398px auth column, height 44px).
 *
 * @example
 * <Button type="submit" size="auth" trailingIcon={<ArrowRightIcon />}>Log in</Button>
 */
export function Button({
  variant = 'primary',
  size = 'md',
  surface = 'solid',
  loading = false,
  disabled,
  leadingIcon,
  trailingIcon,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const useGlass =
    surface === 'glass' &&
    (variant === 'outline' || variant === 'ghost' || variant === 'secondary' || variant === 'soft');

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center transition-colors',
        'focus-visible:outline-none focus-visible:shadow-focus',
        'disabled:cursor-not-allowed',
        variantClass[variant],
        sizeClass[size],
        useGlass && glassControlClass,
        useGlass && variant === 'outline' && 'border-glass-border',
        useGlass && variant === 'ghost' && 'border-transparent bg-glass-field/70',
        useGlass && (variant === 'secondary' || variant === 'soft') && 'border-glass-border',
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          <SpinnerIcon className="size-4 motion-safe:animate-spin" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {leadingIcon}
          {children}
          {trailingIcon}
        </>
      )}
    </button>
  );
}
