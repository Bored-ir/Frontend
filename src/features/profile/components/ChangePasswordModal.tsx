import { useState, type FormEvent } from 'react';

import {
  validateResetPasswordCredentials,
  validateResetSendOtp,
} from '../../auth/lib/validate-reset-password';
import type { ResetPasswordFormErrors } from '../../auth/types/auth';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { LockIcon, PhoneIcon } from '../../../shared/ui/primitives/icons';
import { OtpInput } from '../../../shared/ui/primitives/OtpInput';
import { PasswordInput, PhoneInput, TextInput } from '../../../shared/ui/primitives/Input';
import { useProfileText } from './profile-language';

type ChangePasswordModalProps = {
  onClose: () => void;
};

const captchaSamples = ['YQAL', 'K7P2', 'M4RX'];
const fieldLabelClass =
  'max-w-none [&_label]:text-[0.7rem] [&_label]:font-semibold [&_label]:tracking-[0.04em] [&_label]:text-text-muted';

function RefreshGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-4">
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

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const t = useProfileText();
  const [phone, setPhone] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [captchaIndex, setCaptchaIndex] = useState(0);
  const [errors, setErrors] = useState<ResetPasswordFormErrors>({});
  const [formMessage, setFormMessage] = useState('');
  const captcha = captchaSamples[captchaIndex] ?? captchaSamples[0]!;
  const formId = 'profile-change-password-form';

  function handleSendSms() {
    const nextErrors = validateResetSendOtp(phone, captchaInput);
    if (captchaInput.trim().toUpperCase() !== captcha) {
      nextErrors.captcha = 'Captcha code does not match.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setFormMessage('SMS delivery will be available after API integration.');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateResetPasswordCredentials({
      phone,
      captchaInput,
      otp,
      password,
      passwordConfirm,
    });
    if (captchaInput.trim().toUpperCase() !== captcha) {
      nextErrors.captcha = 'Captcha code does not match.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormMessage('');
      return;
    }
    setFormMessage('Password update will be available after API integration.');
  }

  function refreshCaptcha() {
    setCaptchaIndex((index) => (index + 1) % captchaSamples.length);
    setCaptchaInput('');
    setErrors((current) => {
      const next = { ...current };
      delete next.captcha;
      return next;
    });
    setFormMessage('');
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t('Reset your password')}
      description={t('Follow the steps below to verify your phone and configure your credentials.')}
      surface="glass"
      size="standard"
      className="profile-change-password-modal"
      closeLabel={t('Close dialog')}
      footer={
        <>
          <Button type="button" variant="outline" surface="glass" size="sm" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form={formId} size="sm">
            {t('Confirm')}
          </Button>
        </>
      }
    >
      <form id={formId} className="space-y-3.5 sm:space-y-4" onSubmit={handleSubmit} noValidate>
        <PhoneInput
          label={t('Phone number')}
          surface="glass"
          density="auth"
          name="phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder={t('Enter your phone number')}
          autoComplete="tel"
          {...(errors.phone ? { error: t(errors.phone) } : {})}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="space-y-1.5">
          <p className="text-[0.7rem] font-semibold tracking-[0.04em] text-text-muted">
            {t('Captcha verification')}
          </p>
          <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
            <div className="relative flex h-[2.875rem] min-w-0 items-center overflow-hidden rounded-control border border-glass-border bg-glass-field/80">
              <div
                aria-label={t('Captcha preview: {code}', { code: captcha })}
                className="relative flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden bg-[#f3efe8] font-mono text-2xl font-bold tracking-[0.3em] text-[#393342]"
                role="img"
                dir="ltr"
              >
                <span
                  className="absolute inset-x-0 top-1/2 h-px rotate-6 bg-[#393342]/30"
                  aria-hidden="true"
                />
                <span className="relative -rotate-2 line-through decoration-primary/60">
                  {captcha}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                surface="glass"
                size="icon"
                className="h-full w-10 shrink-0 rounded-none border-0 border-s border-glass-border"
                aria-label={t('Refresh captcha')}
                onClick={refreshCaptcha}
              >
                <RefreshGlyph />
              </Button>
            </div>
            <TextInput
              label={t('Captcha code')}
              surface="glass"
              density="auth"
              name="captcha"
              value={captchaInput}
              onChange={(event) => setCaptchaInput(event.target.value)}
              placeholder={t('ENTER CODE ABOVE')}
              autoComplete="off"
              {...(errors.captcha ? { error: t(errors.captcha) } : {})}
              leading={<LockIcon className="size-4 text-text-muted" />}
              containerClassName={`${fieldLabelClass} [&_label]:sr-only`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 min-[450px]:flex-row min-[450px]:items-center">
          <OtpInput
            label={t('SMS verification code')}
            surface="glass"
            value={otp}
            onChange={setOtp}
            className="min-w-0 flex-1 [&_legend]:sr-only"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSendSms}
            className="self-end min-[450px]:shrink-0"
          >
            {t('Send SMS')}
          </Button>
        </div>
        {errors.otp ? (
          <p className="text-xs text-danger-foreground" role="alert">
            {t(errors.otp)}
          </p>
        ) : null}

        <PasswordInput
          label={t('New password')}
          surface="glass"
          density="auth"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={t('Enter your new password')}
          autoComplete="new-password"
          {...(errors.password ? { error: t(errors.password) } : {})}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label={t('Confirm new password')}
          surface="glass"
          density="auth"
          name="passwordConfirm"
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          placeholder={t('Confirm your new password')}
          autoComplete="new-password"
          {...(errors.passwordConfirm ? { error: t(errors.passwordConfirm) } : {})}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        {formMessage ? (
          <p className="text-sm text-text-muted" role="status">
            {t(formMessage)}
          </p>
        ) : null}
        {errors.form ? (
          <p className="text-sm text-danger-foreground" role="alert">
            {t(errors.form)}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
