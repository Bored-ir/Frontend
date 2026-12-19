import type { SVGProps } from 'react';
import { homeIconCodes, homeIconRegistry, type HomeIconCode } from '../lib/dashboard-icon-registry';
import { MaterialSymbol } from '../../../shared/ui/primitives/MaterialSymbol';

export { type HomeIconCode } from '../lib/dashboard-icon-registry';

export function BoardsGridIcon(props: SVGProps<SVGSVGElement>) {
  return <MaterialSymbol name="dashboard" className={props.className} />;
}

export function HomeGlyph({
  code,
  filled = false,
  ...props
}: { code: string; filled?: boolean } & SVGProps<SVGSVGElement>) {
  const iconCode = homeIconCodes.includes(code as HomeIconCode) ? (code as HomeIconCode) : 'folder';
  const symbol = homeSymbols[iconCode];
  return <MaterialSymbol name={symbol} filled={filled} className={props.className} />;
}

const homeSymbols: Record<HomeIconCode, string> = {
  'graduation-cap': 'school',
  terminal: 'terminal',
  flask: 'science',
  sparkles: 'auto_awesome',
  board: 'view_kanban',
  mobile: 'smartphone',
  globe: 'language',
  eye: 'visibility',
  calendar: 'calendar_month',
  folder: 'folder',
  star: 'star',
  chart: 'insert_chart',
  code: 'code',
  palette: 'palette',
  lightbulb: 'lightbulb',
  rocket: 'rocket_launch',
  briefcase: 'business_center',
  music: 'music_note',
  camera: 'photo_camera',
  heart: 'favorite',
};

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
