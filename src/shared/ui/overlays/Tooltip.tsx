import { useId, useState, type ReactNode } from 'react';

import { cn } from '../../lib/cn';

export type TooltipProps = {
  content: string;
  children: ReactNode;
  className?: string;
};

export function Tooltip({ content, children, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>
      {open ? (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-[calc(100%+0.5rem)] start-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md bg-tooltip px-2.5 py-1.5 text-xs text-on-primary shadow-md"
        >
          {content}
          <span
            aria-hidden
            className="absolute top-full start-1/2 -translate-x-1/2 border-4 border-transparent border-t-tooltip"
          />
        </span>
      ) : null}
    </span>
  );
}
