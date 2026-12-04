import type { SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement>;
function base(props: Props) {
  return {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    ...props,
  };
}
export function ThumbsUpIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm0 0 5-8c2 0 3 1 2 4l-1 4h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7" />
    </svg>
  );
}
export function ThumbsDownIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3Zm0 0 5 8c2 0 3-1 2-4l-1-4h6a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7" />
    </svg>
  );
}
export function PinIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="m16 3 5 5-4 1-4 4-1 5-2-2-6 5 5-6-2-2 5-1 4-4 0-5Z" />
    </svg>
  );
}
export function EyeHiddenIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <path d="m3 3 18 18" />
    </svg>
  );
}
export function LockAccessIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
export function ViewAccessIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EditAccessIcon(props: Props) {
  return (
    <svg {...base(props)}>
      <path d="M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z" />
    </svg>
  );
}
