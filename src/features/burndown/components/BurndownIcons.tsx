import { MaterialSymbol } from '../../../shared/ui/primitives/MaterialSymbol';
import { EyeIcon, LockIcon, PencilIcon } from '../../../shared/ui/primitives/icons';
import type { BurndownAccessMode } from '../types/burndown';

type SprintAccessIconProps = {
  mode: BurndownAccessMode;
};

export function SprintAccessIcon({ mode }: SprintAccessIconProps) {
  if (mode === 'disable') return <LockIcon className="size-4" />;
  if (mode === 'view') return <EyeIcon className="size-4" />;
  return <PencilIcon className="size-4" />;
}

export function CsvIcon() {
  return <MaterialSymbol name="download" className="size-4" />;
}

export function SummaryIcon({ kind }: { kind: 'total' | 'completed' | 'remaining' }) {
  const symbol = kind === 'total' ? 'summarize' : kind === 'completed' ? 'task_alt' : 'schedule';
  return (
    <span className="grid size-7 place-items-center rounded-control bg-warning-soft text-warning-foreground">
      <MaterialSymbol name={symbol} className="size-5" />
    </span>
  );
}
