import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { authCopy } from '../../lib/auth-copy';
import { AnimatedSprintBoard } from './AnimatedSprintBoard';

type LoginHeroProps = {
  className?: string;
  language?: Language;
};

export function LoginHero({ className, language = 'en' }: LoginHeroProps) {
  const copy = authCopy(language);

  return (
    <div
      className={cn(
        'login-panel-enter flex w-full min-w-0 flex-col gap-5',
        'text-center sm:gap-6 lg:gap-8 lg:text-start',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 sm:space-y-4 md:space-y-5 lg:mx-0 lg:pt-1">
        <h2 className="max-w-full text-balance text-[1.65rem] font-bold leading-[1.2] tracking-tight text-text min-[400px]:text-[1.85rem] sm:text-4xl sm:leading-[1.15] md:text-[2.75rem] lg:text-[3.1rem]">
          {language === 'fa' ? (
            <>
              {copy.loginHeroLead} <span className="text-primary">{copy.brandName}</span>
              {copy.loginHeroTrail}
            </>
          ) : (
            <>
              {copy.loginHeroTitle} <span className="text-primary">{copy.loginHeroAccent}</span>
            </>
          )}
        </h2>
        <p className="mx-auto max-w-md text-pretty text-sm leading-relaxed text-text-muted sm:text-base md:text-lg lg:mx-0 lg:max-w-xl">
          {copy.loginHeroBody}
        </p>
      </div>

      <AnimatedSprintBoard
        className="mx-auto w-full max-w-xl lg:mx-0 lg:max-w-none"
        language={language}
      />
    </div>
  );
}
