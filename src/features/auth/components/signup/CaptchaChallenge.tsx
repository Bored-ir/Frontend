import type { SVGProps } from 'react';

import { cn } from '../../../../shared/lib/cn';
import { glassFieldClass } from '../../../../shared/ui/glass';
import type { CaptchaChallenge as CaptchaChallengeData } from '../../types/auth';

type CaptchaChallengeProps = {
  challenge: CaptchaChallengeData | null;
  loading?: boolean;
  onRefresh: () => void;
  disabled?: boolean;
  className?: string;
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

/**
 * Captcha image from the API with an in-field refresh control.
 * Do not overlay decorative noise — it hides the real challenge text.
 */
export function CaptchaChallenge({
  challenge,
  loading,
  onRefresh,
  disabled,
  className,
}: CaptchaChallengeProps) {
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
          alt="Captcha challenge"
          className={cn(
            'signup-captcha-image absolute inset-y-0 start-0 end-10 object-contain object-center',
            loading && 'opacity-50',
          )}
          draggable={false}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center px-2 text-xs text-text-muted">
          {loading ? 'Loading captcha…' : 'Captcha unavailable'}
        </span>
      )}

      <button
        type="button"
        aria-label="Refresh captcha"
        className="signup-captcha-refresh absolute end-0 top-0 z-[3] flex h-full w-10 items-center justify-center text-text-muted hover:text-text disabled:opacity-60"
        onClick={onRefresh}
        disabled={disabled || loading}
      >
        <RefreshIcon className={cn('size-4', loading && 'animate-spin')} />
      </button>
    </div>
  );
}
