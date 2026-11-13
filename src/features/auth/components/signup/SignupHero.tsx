import type { SVGProps } from 'react';

import { cn } from '../../../../shared/lib/cn';

type SignupHeroProps = {
  className?: string;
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

const FEATURES = [
  {
    title: 'Organize your work',
    body: 'Turn ideas into clear plans and actionable tasks effortlessly.',
    Icon: BoltIcon,
  },
  {
    title: 'Keep your team aligned',
    body: 'Share progress, set priorities, and stay in sync across workspaces.',
    Icon: TeamIcon,
  },
  {
    title: 'Deliver results faster',
    body: 'Track milestones, reduce bottlenecks, and hit your target goals.',
    Icon: ChartIcon,
  },
] as const;

export function SignupHero({ className }: SignupHeroProps) {
  return (
    <div
      className={cn(
        'login-panel-enter flex w-full min-w-0 flex-col gap-6',
        'text-center sm:gap-8 sm:text-start',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 sm:mx-0 sm:space-y-4 md:space-y-5">
        <p className="inline-flex max-w-full items-center gap-2 rounded-full bg-primary-soft px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.06em] text-primary-foreground sm:px-3 sm:py-1.5 sm:text-[0.7rem] sm:tracking-[0.08em]">
          <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
          <span className="truncate">PROJECT MANAGEMENT FOR MODERN TEAMS</span>
        </p>
        <h2 className="text-[1.85rem] font-bold leading-[1.12] tracking-tight text-text min-[400px]:text-3xl sm:text-4xl md:text-[2.75rem] lg:text-[3.1rem]">
          Get started with <span className="text-primary">KarBoard</span>
        </h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-text-muted sm:mx-0 sm:text-base md:text-lg">
          Plan, track, and deliver work with a modern project management platform built for teams
          that move fast.
        </p>
      </div>

      <ul className="mx-auto flex w-full max-w-xl flex-col gap-4 text-start sm:mx-0 sm:gap-5">
        {FEATURES.map(({ title, body, Icon }) => (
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
