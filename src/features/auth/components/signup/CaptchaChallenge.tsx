// import type { SVGProps } from 'react';
import { MaterialSymbol } from '../../../../shared/ui/primitives/MaterialSymbol';
import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { glassFieldClass } from '../../../../shared/ui/glass';
import { authCopy } from '../../lib/auth-copy';
import type { LocalCaptchaChallenge } from '../../types/auth';

type CaptchaChallengeProps = {
  challenge: LocalCaptchaChallenge | null;
  loading?: boolean;
  onRefresh: () => void;
  disabled?: boolean;
  language?: Language;
  className?: string;
};

export function RefreshIcon({ className }: { className?: string }) {
  return <MaterialSymbol name="refresh" className={className} />;
}

/**
 * Captcha image from the API with an in-field refresh control.
 * Do not overlay decorative noise — it hides the real challenge text.
 */
export function CaptchaChallenge({
  challenge,
  loading,
  onRefresh,
  disabled,
  language = 'en',
  className,
}: CaptchaChallengeProps) {
  const copy = authCopy(language);
  return (
    <div
      dir="ltr"
      className={cn(
        glassFieldClass,
        'signup-captcha-challenge relative h-[2.875rem] min-w-0 overflow-hidden rounded-control',
        className,
      )}
    >
      {challenge?.captchaImageUrl ? (
        <img
          src={challenge.captchaImageUrl}
          alt={copy.captchaChallenge}
          className={cn(
            'signup-captcha-image absolute inset-y-0 start-0 end-10 object-contain object-center',
            loading && 'opacity-50',
          )}
          draggable={false}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center px-2 text-xs text-text-muted">
          {loading ? copy.loadingCaptcha : copy.captchaUnavailable}
        </span>
      )}

      <button
        type="button"
        aria-label={copy.refreshCaptchaLabel}
        className="signup-captcha-refresh absolute end-0 top-0 z-[3] flex h-full w-10 items-center justify-center text-text-muted hover:text-text disabled:opacity-60"
        onClick={onRefresh}
        disabled={disabled || loading}
      >
        <RefreshIcon className={cn('size-4', loading && 'animate-spin')} />
      </button>
    </div>
  );
}
