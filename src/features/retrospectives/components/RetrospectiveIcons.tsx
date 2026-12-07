import type { SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement>;
type ThumbProps = Props & { filled?: boolean };
type ThumbIconProps = ThumbProps & { rotation?: 180 };
const thumbPath =
  'M3.7 10.2h3.6l3.5-5.3c.7-1 1.2-2.4 1.6-3.2.35-.7 1.05-1.1 1.85-1.1 1.35 0 2.3 1.25 2.02 2.57l-1.2 6.13h3.13c1.98 0 3.42 1.9 2.9 3.81l-1.58 5.8a3.03 3.03 0 0 1-2.92 2.24H7.3H3.7c-.94 0-1.7-.76-1.7-1.7v-7.55c0-.94.76-1.7 1.7-1.7Z';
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
function ThumbIcon({ filled = false, rotation, ...props }: ThumbIconProps) {
  return (
    <svg
      {...base({
        ...props,
        fill: filled ? 'currentColor' : 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
      })}
    >
      <path d={thumbPath} transform={rotation ? `rotate(${rotation} 12 12)` : undefined} />
    </svg>
  );
}
export function ThumbsUpIcon(props: ThumbProps) {
  return <ThumbIcon {...props} />;
}
export function ThumbsDownIcon(props: ThumbProps) {
  return <ThumbIcon {...props} rotation={180} />;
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
