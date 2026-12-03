import type { SVGProps } from 'react';

import { EyeIcon, LockIcon } from '../../../shared/ui/primitives/icons';
import type { BurndownAccessMode } from '../types/burndown';

type SprintAccessIconProps = {
  mode: BurndownAccessMode;
};

export function SprintAccessIcon({ mode }: SprintAccessIconProps) {
  if (mode === 'disable') return <LockIcon className="size-4" />;
  if (mode === 'view') return <EyeIcon className="size-4" />;
  return <BurndownEditAccessIcon className="size-4" />;
}

export function CsvIcon({ className = 'burndown-export-icon' }: { className?: string } = {}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 18v3h14v-3" />
    </svg>
  );
}

export function SummaryIcon({ kind }: { kind: 'total' | 'completed' | 'remaining' }) {
  return (
    <span className="grid size-7 place-items-center rounded-control bg-warning-soft text-warning-foreground">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="size-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind === 'total' ? (
          <>
            <rect x="5" y="5" width="14" height="16" rx="1.5" />
            <path d="M9 5V3h6v2M8.5 10h7M8.5 13.5h7M8.5 17h4" />
          </>
        ) : null}
        {kind === 'completed' ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m7.5 12 3 3 6-6" />
          </>
        ) : null}
        {kind === 'remaining' ? (
          <path d="M6 3h12M6 21h12M7 4c0 4 1.7 5.5 5 8-3.3 2.5-5 4-5 8m10-16c0 4-1.7 5.5-5 8 3.3 2.5 5 4 5 8" />
        ) : null}
      </svg>
    </span>
  );
}

function BurndownEditAccessIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z" />
    </svg>
  );
}
