import { authHref } from '../../../../shared/hooks/usePathname';
import { useEffect, useRef } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { glassPanelClass } from '../../../../shared/ui/glass';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../../shared/ui/primitives/Checkbox';
import { ArrowRightIcon, LockIcon, PhoneIcon } from '../../../../shared/ui/primitives/icons';
import { PasswordInput, PhoneInput } from '../../../../shared/ui/primitives/Input';
import { useLoginForm } from '../../hooks/useLoginForm';
import { authCopy } from '../../lib/auth-copy';
import { localizeAuthMessage } from '../../lib/localize-auth-message';
import { formatPhoneForDisplay } from '../../lib/validate-login';
import type { AuthApi, AuthUser } from '../../types/auth';
import { KarBoardLogo } from './KarBoardLogo';

type LoginFormProps = {
  className?: string;
  authApi?: AuthApi;
  language?: Language;
  onSuccess?: (user: AuthUser) => void;
};

const fieldLabelClass =
  'max-w-none [&_label]:text-[0.7rem] [&_label]:font-semibold [&_label]:tracking-[0.08em] [&_label]:text-text-muted';

export function LoginForm({ className, authApi, language = 'en', onSuccess }: LoginFormProps) {
  const copy = authCopy(language);
  const toast = useToast();
  const form = useLoginForm({
    ...(authApi ? { authApi } : {}),
    language,
    ...(onSuccess ? { onSuccess } : {}),
  });
  const phoneError = form.errors.phone;
  const passwordError = form.errors.password;
  const lastToastKey = useRef<string | null>(null);

  useEffect(() => {
    if (form.errors.form) {
      const description = localizeAuthMessage(form.errors.form, language);
      const key = `error:${language}:${description}`;
      if (lastToastKey.current !== key) {
        lastToastKey.current = key;
        toast.push({
          title: copy.loginFailed,
          description,
          tone: 'error',
        });
      }
      return;
    }

    if (form.status === 'success' && form.user) {
      const key = `success:${language}:${form.user.phone}`;
      if (lastToastKey.current !== key) {
        lastToastKey.current = key;
        toast.push({
          title: copy.loggedInTitle,
          description: copy.loggedInBody,
          tone: 'success',
        });
      }
    }
  }, [
    copy.loginFailed,
    copy.loggedInBody,
    copy.loggedInTitle,
    form.errors.form,
    form.status,
    form.user,
    language,
    toast,
  ]);

  return (
    <section
      className={cn(
        glassPanelClass,
        'login-panel-enter login-auth-panel relative w-full rounded-glass p-6 shadow-lg sm:p-8',
        className,
      )}
      aria-labelledby="login-welcome-heading"
    >
      <KarBoardLogo className="mb-5 sm:mb-6" language={language} />
      <div className="mb-5 sm:mb-7">
        <h1
          id="login-welcome-heading"
          className="text-[1.6rem] font-bold tracking-tight text-text sm:text-[1.75rem]"
        >
          {copy.welcomeBack}
        </h1>
        {copy.loginSubtitle ? (
          <p className="mt-1 text-sm text-text-muted">{copy.loginSubtitle}</p>
        ) : null}
      </div>

      <form className="space-y-4 sm:space-y-5" onSubmit={form.handleSubmit} noValidate>
        <PhoneInput
          label={copy.phoneNumber}
          surface="glass"
          density="auth"
          name="phone"
          value={formatPhoneForDisplay(form.phone, language)}
          onChange={(event) => form.setPhone(event.target.value)}
          placeholder={copy.phonePlaceholder}
          autoComplete="tel"
          maxLength={11}
          dir={language === 'fa' && !form.phone ? 'rtl' : 'ltr'}
          lang={language === 'fa' ? 'fa' : 'en'}
          inputMode="numeric"
          {...(phoneError ? { error: phoneError } : {})}
          disabled={form.isSubmitting}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label={copy.password}
          surface="glass"
          density="auth"
          name="password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          placeholder={copy.passwordPlaceholder}
          autoComplete="current-password"
          dir={language === 'fa' && !form.password ? 'rtl' : 'ltr'}
          {...(passwordError ? { error: passwordError } : {})}
          disabled={form.isSubmitting}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
          <Checkbox
            label={copy.rememberMe}
            checked={form.rememberMe}
            disabled={form.isSubmitting}
            onChange={(event) => form.setRememberMe(event.target.checked)}
          />
          <a
            href={authHref('/reset-password')}
            className="text-sm font-medium text-primary-foreground underline-offset-2 hover:underline"
          >
            {copy.forgotPassword}
          </a>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="auth"
          loading={form.isSubmitting}
          trailingIcon={
            <ArrowRightIcon className={cn('size-4', language === 'fa' && 'rotate-180')} />
          }
          className="mt-2 max-w-none"
        >
          {copy.logIn}
        </Button>
      </form>

      <div className="mt-7 space-y-4 sm:mt-8">
        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="h-px flex-1 bg-border/80" />
          <span className="shrink-0 bg-transparent px-0.5">{copy.newToKarBoard}</span>
          <span className="h-px flex-1 bg-border/80" />
        </div>
        <div className="flex justify-center">
          <a
            href={authHref('/signup')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-foreground underline-offset-2 hover:underline"
          >
            {copy.createAnAccount}
            <ArrowRightIcon className={cn('size-3.5', language === 'fa' && 'rotate-180')} />
          </a>
        </div>
      </div>
    </section>
  );
}
