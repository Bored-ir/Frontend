import type { SVGProps } from 'react';
import { homeIconCodes, homeIconRegistry, type HomeIconCode } from '../lib/dashboard-icon-registry';

export { type HomeIconCode } from '../lib/dashboard-icon-registry';

export function BoardsGridIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <rect x="1.5" y="1.5" width="5" height="5" />
      <rect x="9.5" y="1.5" width="5" height="3.5" />
      <rect x="1.5" y="9.5" width="5" height="3.5" />
      <rect x="9.5" y="8" width="5" height="5" />
    </svg>
  );
}

export function HomeGlyph({
  code,
  filled = false,
  ...props
}: { code: string; filled?: boolean } & SVGProps<SVGSVGElement>) {
  const iconCode = homeIconCodes.includes(code as HomeIconCode) ? (code as HomeIconCode) : 'folder';
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={homeIconRegistry[iconCode].path} />
    </svg>
  );
}

export function HomeIcon({
  code,
  className = '',
  size = 'md',
}: {
  code: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const known = homeIconCodes.includes(code as HomeIconCode);
  const iconCode = known ? (code as HomeIconCode) : 'folder';
  const sizeClass = size === 'sm' ? 'size-7' : size === 'lg' ? 'size-14' : 'size-8';
  const glyphSize = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-6' : 'size-[17px]';
  const iconStyle = known ? homeIconRegistry[iconCode].style : 'bg-surface-2 text-text-muted';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md ${sizeClass} ${iconStyle} ${className}`}
      aria-hidden="true"
    >
      <HomeGlyph code={code} className={glyphSize} />
    </span>
  );
}
