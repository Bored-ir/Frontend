import { cn } from '../../../../shared/lib/cn';

type KarBoardLogoProps = {
  className?: string;
};

export function KarBoardLogo({ className }: KarBoardLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-7 items-end gap-1" aria-hidden>
        <span className="inline-block h-4 w-1.5 rounded-full bg-info" />
        <span className="inline-block h-6 w-1.5 rounded-full bg-primary" />
        <span className="inline-block h-5 w-1.5 rounded-full bg-accent" />
      </span>
      <span className="text-lg font-bold tracking-tight text-text">KarBoard</span>
    </div>
  );
}
