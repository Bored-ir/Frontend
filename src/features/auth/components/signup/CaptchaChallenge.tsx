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
      <path d="M18 3v5h-5M6 21v-5h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Server captcha image from GET /api/accounts/captcha/.
 * Image fills its own box; refresh control sits separately beside it.
 */
export function CaptchaChallenge({
  challenge,
  loading,
  onRefresh,
  disabled,
  className,
}: CaptchaChallengeProps) {
  return (
    <div className={cn('flex h-field min-w-0 items-stretch gap-2', className)}>
      <div
        className={cn(
          glassFieldClass,
          'signup-captcha-challenge relative min-w-0 flex-1 overflow-hidden p-0',
        )}
      >
        {challenge?.captchaImageUrl ? (
          <img
            src={challenge.captchaImageUrl}
            alt="Captcha challenge"
            className={cn(
              'signup-captcha-image absolute inset-0 size-full object-cover object-center',
              loading && 'opacity-50',
            )}
            draggable={false}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-text-muted">
            {loading ? 'Loading captcha…' : 'Captcha unavailable'}
          </span>
        )}

        <span className="signup-captcha-noise" aria-hidden />
        <svg
          className="signup-captcha-scribbles"
          viewBox="0 0 160 44"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d="M2 14 C36 2, 70 36, 104 12 S148 8, 158 22" />
          <path d="M4 32 C40 40, 68 6, 100 30 S140 42, 158 24" />
          <path d="M8 22 H152" />
          <circle cx="22" cy="10" r="1.3" />
          <circle cx="54" cy="34" r="1.1" />
          <circle cx="88" cy="8" r="1.4" />
          <circle cx="118" cy="30" r="1.2" />
          <circle cx="142" cy="16" r="1.3" />
        </svg>
      </div>

      <button
        type="button"
        aria-label="Refresh captcha"
        className={cn(
          glassFieldClass,
          'signup-captcha-refresh flex aspect-square h-field shrink-0 items-center justify-center text-text-muted hover:text-text disabled:opacity-60',
        )}
        onClick={onRefresh}
        disabled={disabled || loading}
      >
        <RefreshIcon className={cn('size-4', loading && 'animate-spin')} />
      </button>
    </div>
  );
}
