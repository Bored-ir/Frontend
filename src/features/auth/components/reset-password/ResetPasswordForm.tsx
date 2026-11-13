import { useEffect, useRef, type SVGProps } from 'react';

import { cn } from '../../../../shared/lib/cn';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { glassPanelClass } from '../../../../shared/ui/glass';
import { Button } from '../../../../shared/ui/primitives/Button';
import { ArrowRightIcon, LockIcon, PhoneIcon } from '../../../../shared/ui/primitives/icons';
import { PasswordInput, PhoneInput, TextInput } from '../../../../shared/ui/primitives/Input';
import { OtpInput } from '../../../../shared/ui/primitives/OtpInput';
import { useResetPasswordForm } from '../../hooks/useResetPasswordForm';
import { formatOtpExpiry } from '../../lib/validate-reset-password';
import type { AuthApi } from '../../types/auth';
import { KarBoardLogo } from '../login/KarBoardLogo';
import { CaptchaChallenge } from '../signup/CaptchaChallenge';

type ResetPasswordFormProps = {
  className?: string;
  authApi?: AuthApi;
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
  onSuccessNavigate,
}: ResetPasswordFormProps) {
  const toast = useToast();
  const lastFormErrorKey = useRef<string | null>(null);
  const suppressNextFormErrorToast = useRef(false);

  const form = useResetPasswordForm({
    ...(authApi ? { authApi } : {}),
    onOtpSent: () => {
      toast.push({
        title: 'SMS sent',
        description: 'Enter the 6-digit verification code we sent to your phone.',
        tone: 'success',
      });
    },
    onOtpError: (message) => {
      suppressNextFormErrorToast.current = true;
      toast.push({
        title: 'Could not send SMS',
        description: message,
        tone: 'error',
      });
    },
    onSuccess: () => {
      toast.push({
        title: 'Password reset',
        description: 'Your password was updated. You can sign in now.',
        tone: 'success',
      });
    },
  });

  useEffect(() => {
    if (!form.errors.form) {
      lastFormErrorKey.current = null;
      return;
    }
    if (suppressNextFormErrorToast.current) {
      suppressNextFormErrorToast.current = false;
      lastFormErrorKey.current = `error:${form.errors.form}`;
      return;
    }
    const key = `error:${form.errors.form}`;
    if (lastFormErrorKey.current === key) return;
    lastFormErrorKey.current = key;
    toast.push({
      title: 'Password reset failed',
      description: form.errors.form,
      tone: 'error',
    });
  }, [form.errors.form, toast]);

  useEffect(() => {
    if (form.status !== 'success') return;
    const timer = window.setTimeout(() => onSuccessNavigate?.(), 900);
    return () => window.clearTimeout(timer);
  }, [form.status, onSuccessNavigate]);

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
      <KarBoardLogo className="mb-4 sm:mb-5" />

      <div className="mb-4 space-y-1 sm:mb-5">
        <h1
          id="reset-password-heading"
          className="text-[1.45rem] font-bold tracking-tight text-text sm:text-[1.6rem]"
        >
          Reset your password
        </h1>
        <p className="text-sm text-text-muted">
          Follow the steps below to verify your phone and configure your credentials.
        </p>
      </div>

      <form className="space-y-3.5 sm:space-y-4" onSubmit={form.handleSubmit} noValidate>
        <PhoneInput
          label="Phone number"
          surface="glass"
          density="auth"
          name="phone"
          value={form.phone}
          onChange={(event) => form.setPhone(event.target.value)}
          placeholder="Enter your phone number"
          autoComplete="tel"
          {...(form.errors.phone ? { error: form.errors.phone } : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="space-y-1.5">
          <p className="text-[0.7rem] font-semibold tracking-[0.04em] text-text-muted">
            Captcha verification
          </p>
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
            <CaptchaChallenge
              challenge={form.captcha}
              loading={form.isLoadingCaptcha}
              onRefresh={() => void form.refreshCaptcha()}
              disabled={form.isSubmitting || form.isSendingOtp}
            />
            <TextInput
              label="Captcha code"
              surface="glass"
              density="auth"
              name="captcha"
              value={form.captchaInput}
              onChange={(event) => form.setCaptchaInput(event.target.value)}
              placeholder="ENTER CODE ABOVE"
              autoComplete="off"
              {...(form.errors.captcha ? { error: form.errors.captcha } : {})}
              disabled={form.isSubmitting || form.isSendingOtp || form.isLoadingCaptcha}
              leading={<ShieldIcon className="size-4 text-text-muted" />}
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
              Expires in {formatOtpExpiry(form.otpSecondsLeft)}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-start">
            <OtpInput
              label="SMS verification code"
              surface="glass"
              value={form.otp}
              onChange={form.setOtp}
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
              {form.isSendingOtp ? 'Sending…' : 'Send SMS'}
            </button>
          </div>
          {form.errors.otp ? (
            <p className="text-xs text-danger-foreground" role="alert">
              {form.errors.otp}
            </p>
          ) : null}
        </div>

        <PasswordInput
          label="New password"
          surface="glass"
          density="auth"
          name="password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          placeholder="Enter your new password"
          autoComplete="new-password"
          {...(form.errors.password ? { error: form.errors.password } : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label="Confirm new password"
          surface="glass"
          density="auth"
          name="passwordConfirm"
          value={form.passwordConfirm}
          onChange={(event) => form.setPasswordConfirm(event.target.value)}
          placeholder="Confirm your new password"
          autoComplete="new-password"
          {...(form.errors.passwordConfirm ? { error: form.errors.passwordConfirm } : {})}
          disabled={form.isSubmitting || form.isSendingOtp}
          leading={<RefreshIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <Button
          type="submit"
          variant="primary"
          size="auth"
          loading={form.isSubmitting}
          trailingIcon={<ArrowRightIcon className="size-4" />}
          className="mt-1 max-w-none"
        >
          Reset password
        </Button>
      </form>

      <p className="mt-5 text-center text-sm sm:mt-6">
        <a
          href="/login"
          className="font-semibold text-primary-foreground underline-offset-2 hover:underline"
        >
          ← Return to KarBoard Login
        </a>
      </p>
    </section>
  );
}
