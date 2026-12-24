import { authHref } from '../../../../shared/hooks/usePathname';
import { useEffect, useRef, type SVGProps } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { toPersianDigits } from '../../../../shared/lib/normalize-digits';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { glassPanelClass } from '../../../../shared/ui/glass';
import { Button } from '../../../../shared/ui/primitives/Button';
import { ArrowRightIcon, LockIcon, PhoneIcon } from '../../../../shared/ui/primitives/icons';
import { PasswordInput, PhoneInput, TextInput } from '../../../../shared/ui/primitives/Input';
import { OtpInput } from '../../../../shared/ui/primitives/OtpInput';
import { useResetPasswordForm } from '../../hooks/useResetPasswordForm';
import { authCopy } from '../../lib/auth-copy';
import { localizeAuthMessage } from '../../lib/localize-auth-message';
import { formatOtpExpiry } from '../../lib/otp-expiry';
import { formatPhoneForDisplay } from '../../lib/validate-login';
import type { AuthApi } from '../../types/auth';
import { KarBoardLogo } from '../login/KarBoardLogo';
import { CaptchaChallenge } from '../signup/CaptchaChallenge';

type ResetPasswordFormProps = {
  className?: string;
  authApi?: AuthApi;
  language?: Language;
  onSuccessNavigate?: () => void;
};

type MiniIconProps = SVGProps<SVGSVGElement>;

function RefreshIcon(props: MiniIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={props.className}>
      <path
        d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M18 3v5h-5M6 21v-5h5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ShieldIcon(props: MiniIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={props.className}>
      <path
        d="M12 3 5 6v5c0 5 3.2 8.4 7 9.5 3.8-1.1 7-4.5 7-9.5V6l-7-3Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="m9.5 12 1.8 1.8L15 10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

const fieldLabelClass =
  'max-w-none [&_label]:text-[0.7rem] [&_label]:font-semibold [&_label]:tracking-[0.04em] [&_label]:text-text-muted';

export function ResetPasswordForm({
  className,
  authApi,
  language = 'en',
  onSuccessNavigate,
}: ResetPasswordFormProps) {
  const copy = authCopy(language);
  const toast = useToast();
  const toastRef = useRef(toast);
  const copyRef = useRef(copy);
  const languageRef = useRef(language);
  const lastFormErrorKey = useRef<string | null>(null);
  const suppressNextFormErrorToast = useRef(false);

  useEffect(() => {
    toastRef.current = toast;
    copyRef.current = copy;
    languageRef.current = language;
  }, [toast, copy, language]);

  const form = useResetPasswordForm({
    ...(authApi ? { authApi } : {}),
    language,
    onOtpSent: () => {
      toastRef.current.push({
        title: copyRef.current.smsSentTitle,
        description: copyRef.current.smsSentBody,
        tone: 'success',
      });
    },
    onOtpError: (message) => {
      suppressNextFormErrorToast.current = true;
      toastRef.current.push({
        title: copyRef.current.smsFailedTitle,
        description: localizeAuthMessage(message, languageRef.current),
        tone: 'error',
      });
    },
    onSuccess: () => {
      toastRef.current.push({
        title: copyRef.current.passwordResetTitle,
        description: copyRef.current.passwordResetBody,
        tone: 'success',
      });
      window.setTimeout(() => onSuccessNavigate?.(), 900);
    },
  });

  useEffect(() => {
    if (!form.errors.form) return;
    if (suppressNextFormErrorToast.current) {
      suppressNextFormErrorToast.current = false;
      lastFormErrorKey.current = `error:${language}:${form.errors.form}`;
      return;
    }
    const description = localizeAuthMessage(form.errors.form, language);
    const key = `error:${language}:${description}`;
    if (lastFormErrorKey.current === key) return;
    lastFormErrorKey.current = key;
    toastRef.current.push({
      title: copy.resetFailed,
      description,
      tone: 'error',
    });
  }, [copy.resetFailed, form.errors.form, language]);

  const showExpiry = form.otpSent && form.otpSecondsLeft > 0;

  return (
    <section
      className={cn(
        glassPanelClass,
        'login-panel-enter login-auth-panel relative w-full rounded-glass p-5 shadow-lg sm:p-7',
        className,
      )}
      aria-labelledby="reset-password-heading"
    >
      <KarBoardLogo className="mb-4 sm:mb-5" language={language} />

      <div className="mb-4 sm:mb-5">
        <h1
          id="reset-password-heading"
          className="text-[1.45rem] font-bold tracking-tight text-text sm:text-[1.6rem]"
        >
          {copy.resetHeading}
        </h1>
      </div>

      <form className="space-y-3.5 sm:space-y-4" onSubmit={form.handleSubmit} noValidate>
        <PhoneInput
          label={copy.signupPhone}
          surface="glass"
          density="auth"
          name="phone"
          value={formatPhoneForDisplay(form.phone, language)}
          onChange={(event) => form.setPhone(event.target.value)}
          placeholder={copy.signupPhonePlaceholder}
          autoComplete="tel"
          maxLength={11}
          dir={language === 'fa' && !form.phone ? 'rtl' : 'ltr'}
          lang={language === 'fa' ? 'fa' : 'en'}
          inputMode="numeric"
          {...(form.errors.phone
            ? { error: localizeAuthMessage(form.errors.phone, language) }
            : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="space-y-1.5">
          <p className="text-[0.7rem] font-semibold tracking-[0.04em] text-text-muted">
            {copy.captchaVerification}
          </p>
          <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-2">
            <CaptchaChallenge
              challenge={form.captcha}
              loading={form.isLoadingCaptcha}
              onRefresh={() => void form.refreshCaptcha()}
              disabled={form.isSubmitting || form.isSendingOtp}
            />
            <TextInput
              label={copy.captchaCode}
              surface="glass"
              density="auth"
              name="captcha"
              value={form.captchaInput}
              onChange={(event) => form.setCaptchaInput(event.target.value)}
              placeholder={copy.resetCaptchaPlaceholder}
              autoComplete="off"
              dir={language === 'fa' && !form.captchaInput ? 'rtl' : 'ltr'}
              {...(form.errors.captcha
                ? { error: localizeAuthMessage(form.errors.captcha, language) }
                : {})}
              disabled={form.isSubmitting || form.isSendingOtp || form.isLoadingCaptcha}
              leading={<ShieldIcon className="size-4 text-text-muted max-[360px]:hidden" />}
              containerClassName={cn(fieldLabelClass, '[&_label]:sr-only')}
            />
          </div>
        </div>

        <div className="space-y-2">
          {showExpiry ? (
            <p
              className="text-end text-xs font-semibold text-warning-foreground"
              aria-live="polite"
            >
              {copy.expiresIn}{' '}
              <bdi dir="ltr">
                {language === 'fa'
                  ? toPersianDigits(formatOtpExpiry(form.otpSecondsLeft))
                  : formatOtpExpiry(form.otpSecondsLeft)}
              </bdi>
            </p>
          ) : null}
          <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-start">
            <OtpInput
              label={copy.smsCode}
              surface="glass"
              value={form.otp}
              onChange={form.setOtp}
              language={language}
              disabled={form.isSubmitting || form.isSendingOtp}
              className="min-w-0 flex-1 [&_legend]:sr-only"
            />
            <button
              type="button"
              className="shrink-0 self-end text-sm font-semibold text-primary-foreground underline-offset-2 hover:underline disabled:opacity-60 min-[420px]:self-center min-[420px]:pt-1"
              onClick={() => void form.handleSendOtp()}
              disabled={
                form.isSubmitting || form.isSendingOtp || form.isLoadingCaptcha || !form.captcha
              }
            >
              {form.isSendingOtp ? copy.sending : copy.sendSms}
            </button>
          </div>
          {form.errors.otp ? (
            <p className="text-xs text-danger-foreground" role="alert">
              {localizeAuthMessage(form.errors.otp, language)}
            </p>
          ) : null}
        </div>

        <PasswordInput
          label={copy.newPassword}
          surface="glass"
          density="auth"
          name="password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          placeholder={copy.newPasswordPlaceholder}
          autoComplete="new-password"
          dir={language === 'fa' && !form.password ? 'rtl' : 'ltr'}
          {...(form.errors.password
            ? { error: localizeAuthMessage(form.errors.password, language) }
            : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label={copy.confirmNewPasswordLabel}
          surface="glass"
          density="auth"
          name="passwordConfirm"
          value={form.passwordConfirm}
          onChange={(event) => form.setPasswordConfirm(event.target.value)}
          placeholder={copy.confirmNewPasswordPlaceholder}
          autoComplete="new-password"
          dir={language === 'fa' && !form.passwordConfirm ? 'rtl' : 'ltr'}
          {...(form.errors.passwordConfirm
            ? { error: localizeAuthMessage(form.errors.passwordConfirm, language) }
            : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<RefreshIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <Button
          type="submit"
          variant="primary"
          size="auth"
          loading={form.isSubmitting}
          trailingIcon={
            <ArrowRightIcon className={cn('size-4', language === 'fa' && 'rotate-180')} />
          }
          className="mt-1 max-w-none"
        >
          {copy.resetPassword}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm sm:mt-6">
        <a
          href={authHref('/login')}
          className="font-semibold text-primary-foreground underline-offset-2 hover:underline"
        >
          {copy.returnToLogin}
        </a>
      </p>
    </section>
  );
}
