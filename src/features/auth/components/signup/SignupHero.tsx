import type { SVGProps } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { authCopy } from '../../lib/auth-copy';

type SignupHeroProps = {
  className?: string;
  language?: Language;
};

type FeatureIconProps = SVGProps<SVGSVGElement>;

function BoltIcon(props: FeatureIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={props.className}>
      <path
        d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TeamIcon(props: FeatureIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={props.className}>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M3.5 19a5.5 5.5 0 0 1 11 0M17 10a3 3 0 1 0 0-6M20.5 19a4.5 4.5 0 0 0-3.5-4.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChartIcon(props: FeatureIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={props.className}>
      <path
        d="M4 19V5M4 19h16M8 16v-5M12 16V8M16 16v-3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SignupHero({ className, language = 'en' }: SignupHeroProps) {
  const copy = authCopy(language);
  const features = [
    { title: copy.featureOrganizeTitle, body: copy.featureOrganizeBody, Icon: BoltIcon },
    { title: copy.featureAlignedTitle, body: copy.featureAlignedBody, Icon: TeamIcon },
    { title: copy.featureDeliverTitle, body: copy.featureDeliverBody, Icon: ChartIcon },
  ] as const;

  return (
    <div
      className={cn(
        'login-panel-enter flex w-full min-w-0 flex-col gap-6',
        'text-center sm:gap-8 lg:text-start',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 sm:space-y-4 md:space-y-5 lg:mx-0 lg:pt-1">
        <h2 className="max-w-full text-balance text-[1.65rem] font-bold leading-[1.2] tracking-tight text-text min-[400px]:text-[1.85rem] sm:text-4xl sm:leading-[1.15] md:text-[2.75rem] lg:text-[3rem]">
          {language === 'fa' ? (
            <>
              {copy.signupHeroLead} <span className="text-primary">{copy.brandName}</span>
              {copy.signupHeroTrail}
            </>
          ) : (
            <>
              {copy.signupHeroTitleLead} <span className="text-primary">{copy.brandName}</span>
            </>
          )}
        </h2>
        <p className="mx-auto max-w-md text-pretty text-sm leading-relaxed text-text-muted sm:text-base md:text-lg lg:mx-0 lg:max-w-xl">
          {copy.signupHeroBody}
        </p>
      </div>

      <ul className="mx-auto flex w-full max-w-xl flex-col gap-4 text-start sm:gap-5 lg:mx-0">
        {features.map(({ title, body, Icon }) => (
          <li key={title} className="flex gap-3 sm:gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/35 text-text sm:size-11">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 space-y-0.5 pt-0.5">
              <p className="text-sm font-semibold text-text sm:text-base">{title}</p>
              <p className="text-xs leading-relaxed text-text-muted sm:text-sm">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
