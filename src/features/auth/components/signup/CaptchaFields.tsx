import type { SVGProps } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { TextInput } from '../../../../shared/ui/primitives/Input';
import { authCopy } from '../../lib/auth-copy';
import { localizeAuthMessage } from '../../lib/localize-auth-message';
import type { CaptchaChallenge as CaptchaChallengeData } from '../../types/auth';
import { CaptchaChallenge, RefreshIcon } from './CaptchaChallenge';
import { TurnstileWidget } from './TurnstileWidget';

type CaptchaFieldsProps = {
  challenge: CaptchaChallengeData | null;
  loading?: boolean;
  onRefresh: () => void;
  disabled?: boolean;
  captchaInput: string;
  onCaptchaInputChange: (value: string) => void;
  captchaError?: string;
  onCaptchaTokenChange: (token: string) => void;
  resetNonce: number;
  language?: Language;
  inputPlaceholder: string;
  inputLabel: string;
  localLayoutClassName: string;
  fieldLabelClassName?: string;
};

type MiniIconProps = SVGProps<SVGSVGElement>;

function CaptchaRefreshButton({
  label,
  onClick,
  disabled,
  loading,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex size-8 items-center justify-center rounded-control text-text-muted hover:text-text focus-visible:shadow-focus disabled:opacity-60"
      onClick={onClick}
      disabled={disabled}
    >
      <RefreshIcon className={cn('size-4', loading && 'animate-spin')} />
    </button>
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

/** Dynamic captcha slot: Turnstile widget or the local image + typed code. */
export function CaptchaFields({
  challenge,
  loading,
  onRefresh,
  disabled,
  captchaInput,
  onCaptchaInputChange,
  captchaError,
  onCaptchaTokenChange,
  resetNonce,
  language = 'en',
  inputPlaceholder,
  inputLabel,
  localLayoutClassName,
  fieldLabelClassName,
}: CaptchaFieldsProps) {
  const copy = authCopy(language);
  const localizedError = captchaError ? localizeAuthMessage(captchaError, language) : undefined;
  const localChallenge = challenge?.provider === 'local' ? challenge : null;
  const showTurnstile = challenge?.provider === 'turnstile';

  // Keep the previous image+input hidden until GET /captcha/ names the provider.
  if (!challenge) {
    return (
      <div className="space-y-1.5">
        <p className="text-xs text-text-muted" role="status">
          {loading ? copy.loadingCaptcha : copy.captchaUnavailable}
        </p>
        {!loading ? (
          <CaptchaRefreshButton
            label={copy.refreshCaptchaLabel}
            onClick={onRefresh}
            {...(disabled ? { disabled: true } : {})}
          />
        ) : null}
        {localizedError ? (
          <p className="text-xs text-danger-foreground" role="alert">
            {localizedError}
          </p>
        ) : null}
      </div>
    );
  }

  if (showTurnstile) {
    return (
      <div className="space-y-1.5">
        <TurnstileWidget
          siteKey={challenge.siteKey}
          resetNonce={resetNonce}
          onTokenChange={onCaptchaTokenChange}
          language={language}
        />
        <CaptchaRefreshButton
          label={copy.refreshCaptchaLabel}
          onClick={onRefresh}
          {...(disabled || loading ? { disabled: true } : {})}
          {...(loading ? { loading: true } : {})}
        />
        {localizedError ? (
          <p className="text-xs text-danger-foreground" role="alert">
            {localizedError}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className={localLayoutClassName}>
        <CaptchaChallenge
          challenge={localChallenge}
          language={language}
          onRefresh={onRefresh}
          {...(loading ? { loading: true } : {})}
          {...(disabled ? { disabled: true } : {})}
        />
        <TextInput
          label={inputLabel}
          surface="glass"
          density="auth"
          name="captcha"
          value={captchaInput}
          onChange={(event) => onCaptchaInputChange(event.target.value)}
          placeholder={inputPlaceholder}
          autoComplete="off"
          dir={language === 'fa' && !captchaInput ? 'rtl' : 'ltr'}
          {...(localizedError ? { error: localizedError } : {})}
          disabled={Boolean(disabled || loading)}
          leading={<ShieldIcon className="size-4 text-text-muted max-[360px]:hidden" />}
          {...(fieldLabelClassName
            ? { containerClassName: cn(fieldLabelClassName, '[&_label]:sr-only') }
            : { containerClassName: '[&_label]:sr-only' })}
        />
      </div>
    </div>
  );
}
