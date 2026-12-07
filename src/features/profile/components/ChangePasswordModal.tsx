import { CaptchaChallenge } from '../../auth/components/signup/CaptchaChallenge';
import { useResetPasswordForm } from '../../auth/hooks/useResetPasswordForm';
import { formatOtpExpiry } from '../../auth/lib/validate-reset-password';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { LockIcon, PhoneIcon } from '../../../shared/ui/primitives/icons';
import { OtpInput } from '../../../shared/ui/primitives/OtpInput';
import { PasswordInput, PhoneInput, TextInput } from '../../../shared/ui/primitives/Input';
import { useProfileLanguage, useProfileText } from './profile-language';

type ChangePasswordModalProps = {
  onClose: () => void;
};

const fieldLabelClass =
  'max-w-none [&_label]:text-[0.7rem] [&_label]:font-semibold [&_label]:tracking-[0.04em] [&_label]:text-text-muted';

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const t = useProfileText();
  const language = useProfileLanguage();
  const formId = 'profile-change-password-form';
  const form = useResetPasswordForm();
  const busy = form.isSubmitting || form.isSendingOtp;
  const disabled = busy || form.status === 'success';
  const success = form.status === 'success';

  function handleClose() {
    if (!busy) onClose();
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title={t('Reset your password')}
      description={t('Follow the steps below to verify your phone and configure your credentials.')}
      surface="glass"
      size="standard"
      className="profile-change-password-modal"
      closeLabel={t('Close dialog')}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            surface="glass"
            size="sm"
            disabled={busy}
            onClick={handleClose}
          >
            {t(success ? 'Done' : 'Cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            size="sm"
            loading={form.isSubmitting}
            disabled={form.status === 'success'}
          >
            {t('Confirm')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="space-y-3.5 sm:space-y-4"
        onSubmit={form.handleSubmit}
        noValidate
      >
        <PhoneInput
          label={t('Phone number')}
          surface="glass"
          density="auth"
          name="phone"
          value={form.phone}
          onChange={(event) => form.setPhone(event.target.value)}
          dir={form.phone ? 'ltr' : language === 'fa' ? 'rtl' : 'ltr'}
          className={language === 'fa' ? 'text-left placeholder:text-right' : undefined}
          placeholder={t('Enter your phone number')}
          autoComplete="tel"
          {...(form.errors.phone ? { error: t(form.errors.phone) } : {})}
          disabled={disabled || form.otpSent}
          leading={<PhoneIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <div className="space-y-1.5">
          <p className="text-[0.7rem] font-semibold tracking-[0.04em] text-text-muted">
            {t('Captcha verification')}
          </p>
          <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
            <CaptchaChallenge
              challenge={form.captcha}
              loading={form.isLoadingCaptcha}
              onRefresh={() => void form.refreshCaptcha()}
              disabled={busy || form.status === 'success'}
            />
            <TextInput
              label={t('Captcha code')}
              surface="glass"
              density="auth"
              name="captcha"
              value={form.captchaInput}
              onChange={(event) => form.setCaptchaInput(event.target.value)}
              placeholder={t('ENTER CODE ABOVE')}
              autoComplete="off"
              {...(form.errors.captcha ? { error: t(form.errors.captcha) } : {})}
              disabled={disabled || form.isLoadingCaptcha || form.status === 'success'}
              leading={<LockIcon className="size-4 text-text-muted" />}
              containerClassName={`${fieldLabelClass} [&_label]:sr-only`}
            />
          </div>
        </div>

        {form.otpSent && form.otpSecondsLeft > 0 ? (
          <p className="text-end text-xs font-semibold text-warning-foreground" aria-live="polite">
            {t('Expires in {time}', { time: formatOtpExpiry(form.otpSecondsLeft) })}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 min-[450px]:flex-row min-[450px]:items-center">
          <OtpInput
            label={t('SMS verification code')}
            surface="glass"
            value={form.otp}
            onChange={form.setOtp}
            disabled={disabled}
            className="min-w-0 flex-1 [&_legend]:sr-only"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void form.handleSendOtp()}
            disabled={busy || form.isLoadingCaptcha || !form.captcha || form.status === 'success'}
            className="self-end min-[450px]:shrink-0"
          >
            {t(form.isSendingOtp ? 'Sending…' : form.otpSent ? 'Resend SMS' : 'Send SMS')}
          </Button>
        </div>
        {form.errors.otp ? (
          <p className="text-xs text-danger-foreground" role="alert">
            {t(form.errors.otp)}
          </p>
        ) : null}

        <PasswordInput
          label={t('New password')}
          surface="glass"
          density="auth"
          name="password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          placeholder={t('Enter your new password')}
          autoComplete="new-password"
          {...(form.errors.password ? { error: t(form.errors.password) } : {})}
          disabled={disabled}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        <PasswordInput
          label={t('Confirm new password')}
          surface="glass"
          density="auth"
          name="passwordConfirm"
          value={form.passwordConfirm}
          onChange={(event) => form.setPasswordConfirm(event.target.value)}
          placeholder={t('Confirm your new password')}
          autoComplete="new-password"
          {...(form.errors.passwordConfirm ? { error: t(form.errors.passwordConfirm) } : {})}
          disabled={disabled}
          leading={<LockIcon className="size-4 text-text-muted" />}
          containerClassName={fieldLabelClass}
        />

        {success ? (
          <p className="text-sm text-success-foreground" role="status">
            {t('Password updated successfully.')}
          </p>
        ) : null}
        {form.errors.form ? (
          <p className="text-sm text-danger-foreground" role="alert">
            {t(form.errors.form)}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
