import { cn } from '../../../../shared/lib/cn';
import { AnimatedSprintBoard } from '../login/AnimatedSprintBoard';

type ResetPasswordHeroProps = {
  className?: string;
};

export function ResetPasswordHero({ className }: ResetPasswordHeroProps) {
  return (
    <div
      className={cn(
        'login-panel-enter flex w-full min-w-0 flex-col gap-5',
        'text-center sm:gap-6 sm:text-start lg:gap-8',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 sm:mx-0 sm:space-y-4 md:space-y-5">
        <p className="inline-flex max-w-full items-center gap-2 rounded-full bg-primary-soft px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.06em] text-primary-foreground sm:px-3 sm:py-1.5 sm:text-[0.7rem] sm:tracking-[0.08em]">
          <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
          <span className="truncate">ACCOUNT RECOVERY</span>
        </p>
        <h2 className="text-[1.85rem] font-bold leading-[1.1] tracking-tight text-text min-[400px]:text-3xl sm:text-4xl md:text-[2.75rem] lg:text-[3.25rem]">
          Recover access <span className="text-primary">quickly.</span>
        </h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-text-muted sm:mx-0 sm:text-base md:text-lg">
          No worries. Verify your registered mobile number and set your new credentials to resume
          your team&apos;s workflow in minutes.
        </p>
      </div>

      <AnimatedSprintBoard className="mx-auto w-full max-w-xl sm:mx-0 lg:max-w-none" />
    </div>
  );
}
