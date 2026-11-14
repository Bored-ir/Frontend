import { useEffect, useRef } from 'react';

import { cn } from '../../../../shared/lib/cn';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { glassPanelClass } from '../../../../shared/ui/glass';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../../shared/ui/primitives/Checkbox';
import { ArrowRightIcon, LockIcon, PhoneIcon } from '../../../../shared/ui/primitives/icons';
import { PasswordInput, PhoneInput } from '../../../../shared/ui/primitives/Input';
import { useLoginForm } from '../../hooks/useLoginForm';
import type { AuthApi, AuthUser } from '../../types/auth';
import { KarBoardLogo } from './KarBoardLogo';

type LoginFormProps = {
  className?: string;
  authApi?: AuthApi;
  onSuccess?: (user: AuthUser) => void;
};

const fieldLabelClass =
  'max-w-none [&_label]:text-[0.7rem] [&_label]:font-semibold [&_label]:tracking-[0.08em] [&_label]:text-text-muted';

export function LoginForm({ className, authApi, onSuccess }: LoginFormProps) {
  const toast = useToast();
  const form = useLoginForm({
    ...(authApi ? { authApi } : {}),
    ...(onSuccess ? { onSuccess } : {}),
  });
  const phoneError = form.errors.phone;
  const passwordError = form.errors.password;
  const lastToastKey = useRef<string | null>(null);

  useEffect(() => {
    if (form.errors.form) {
      const key = `error:${form.errors.form}`;
      if (lastToastKey.current !== key) {
        lastToastKey.current = key;
        toast.push({
          title: 'Login failed',
          description: form.errors.form,
          tone: 'error',
        });
      }
      return;
    }

    if (form.status === 'success' && form.user) {
      const key = `success:${form.user.phone}`;
      if (lastToastKey.current !== key) {
        lastToastKey.current = key;
        toast.push({
          title: 'Logged in successfully',
          description: 'Welcome back to KarBoard.',
          tone: 'success',
        });
      }
    }
  }, [form.errors.form, form.status, form.user, toast]);

  return (
    <section
      className={cn(
        glassPanelClass,
        'login-panel-enter login-auth-panel relative w-full rounded-glass p-6 shadow-lg sm:p-8',
        className,
      )}
      aria-labelledby="login-welcome-heading"
    >
      <KarBoardLogo className="mb-5 sm:mb-6" />
      <div className="mb-5 space-y-1 sm:mb-7">
        <h1
          id="login-welcome-heading"
          className="text-[1.6rem] font-bold tracking-tight text-text sm:text-[1.75rem]"
        >
          Welcome back
        </h1>
        <p className="text-sm text-text-muted">Log in to your account to continue</p>
      </div>

      <form className="space-y-4 sm:space-y-5" onSubmit={form.handleSubmit} noValidate>
        <PhoneInput
          label="PHONE NUMBER"
          surface="glass"
          density="auth"
          name="phone"
          value={form.phone}
          onChange={(event) => form.setPhone(event.target.value)}
          placeholder="0912 345 6789"
          autoComplete="tel"
          {...(phoneError ? { error: phoneError } : {})}
          disabled={form.isSubmitting}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label="PASSWORD"
          surface="glass"
          density="auth"
          name="password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          {...(passwordError ? { error: passwordError } : {})}
          disabled={form.isSubmitting}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
          <Checkbox
            label="Remember me"
            checked={form.rememberMe}
            disabled={form.isSubmitting}
            onChange={(event) => form.setRememberMe(event.target.checked)}
          />
          <a
            href="/reset-password"
            className="text-sm font-medium text-primary-foreground underline-offset-2 hover:underline"
          >
            Forgot password?
          </a>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="auth"
          loading={form.isSubmitting}
          trailingIcon={<ArrowRightIcon className="size-4" />}
          className="mt-2 max-w-none"
        >
          Log in
        </Button>
      </form>

      <div className="mt-7 space-y-4 sm:mt-8">
        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="h-px flex-1 bg-border/80" />
          <span className="shrink-0 bg-transparent px-0.5">New to KarBoard?</span>
          <span className="h-px flex-1 bg-border/80" />
        </div>
        <div className="flex justify-center">
          <a
            href="/signup"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-foreground underline-offset-2 hover:underline"
          >
            Create an account
            <ArrowRightIcon className="size-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
